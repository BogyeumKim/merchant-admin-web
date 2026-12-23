import { useState, type MouseEvent } from 'react'
import { Open24Regular } from '@fluentui/react-icons/headless/svg/open'

import { ScopePicker } from '@/widgets/scoped-list'
import { toScopeFilter, useMerchantScope } from '@/entities/merchant'
import {
  HOLD_STATUSES,
  useSettlementHoldsData,
  useSettlementHoldSummaryData,
  type HoldStatus,
  type SettlementHold,
} from '@/entities/settlement'
import { env } from '@/shared/config/env'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { BottomSheetContent, BottomSheetHeader, SHEET_BODY_CLASS } from '@/shared/ui/bottom-sheet'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { clockIcon } from '@/shared/ui/color-icons'
import { DayGroupedList } from '@/shared/ui/day-grouped-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { Sheet, SheetDescription } from '@/shared/ui/sheet'
import { ListSkeleton, SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailable, ValueUnavailableRows } from '@/shared/ui/value-unavailable'

import { formatMonthDayUnbroken } from '../lib/settlement-format'
import { HOLD_ICON } from '../lib/status-icon'
import { HoldStatusBadge } from '../ui/status-badges'

const getTime = (item: SettlementHold) => item.setDate
const getKey = (item: SettlementHold) => item.id

/**
 * `/settlement/payout-holds`: [안내 한 줄 + 자세히(시트)] → [범위] → [보류 중 | 해제됨] → 금액 합계 → 보류한 날별 목록.
 * 기간 조건을 두지 않는다: 오래전에 걸려 아직 풀리지 않은 보류가 기본 기간에 걸려 빠지면 안 되고, 건수도 많지 않다.
 * 위험 용어(보류)는 순화하지 않는다(docs/references.md 10절).
 */
export function PayoutHoldsPage() {
  const t = useT()
  const [status, setStatus] = useState<HoldStatus>('held')
  const { scope } = useMerchantScope()
  const selected = toScopeFilter(scope?.selected ?? null)
  const query = useSettlementHoldsData({ status, scope: selected })
  const summary = useSettlementHoldSummaryData({ status, scope: selected })
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  const busy = query.isPlaceholderData || summary.isPlaceholderData
  const failed = query.isError && !query.isFetchNextPageError
  const showMerchant = (scope?.selectable ?? false) && selected?.level !== 'mid'

  return (
    <Page>
      <PageHeader title={t('menu.payoutHolds')} backTo="/settlement" />
      <PageContent>
        <HoldGuide />
        <div className="flex flex-col gap-3">
          <ScopePicker />
          <ChipGroup<HoldStatus>
            label={t('txList.section.status')}
            options={HOLD_STATUSES.map((value) => ({ value, label: t(`settle.payoutHold.status.${value}`) }))}
            value={status}
            onValueChange={setStatus}
          />
        </div>

        <Card className="gap-1" aria-busy={busy}>
          <p className="text-sm font-medium text-muted-foreground">{t('settle.payoutHold.total')}</p>
          {summary.data ? (
            <Amount value={summary.data.amount} size="hero" />
          ) : summary.isError ? (
            <Amount unavailable size="hero" />
          ) : (
            <SkeletonText size="3xl" className="w-1/2 leading-tight" />
          )}
          {summary.data || summary.isError ? (
            <p className="text-base font-semibold tabular-nums">
              {summary.data ? t('tx.count', { count: summary.data.count }) : <ValueUnavailable />}
            </p>
          ) : (
            <SkeletonText className="w-24" />
          )}
          <RefreshStatus
            updatedAt={query.dataUpdatedAt}
            refreshing={(query.isFetching && !query.isFetchingNextPage) || summary.isFetching}
            failed={(failed ? query.error : null) ?? summary.error}
            onRefresh={() => {
              void query.refetch()
              void summary.refetch()
            }}
          />
        </Card>

        {query.data ? (
          items.length === 0 && !query.hasNextPage ? (
            <Card padding="none">
              <EmptyState icon={clockIcon} title={t(`settle.payoutHold.empty.${status}`)} />
            </Card>
          ) : (
            <DayGroupedList
              items={items}
              getTime={getTime}
              getKey={getKey}
              renderRow={(item) => <HoldRow item={item} showMerchant={showMerchant} />}
              inset="icon"
              busy={busy}
              footer={
                <LoadMoreFooter
                  hasNextPage={query.hasNextPage}
                  isFetchingNextPage={query.isFetchingNextPage}
                  isFetchNextPageError={query.isFetchNextPageError}
                  onLoadMore={() => void query.fetchNextPage()}
                  skeletonIcon
                  pageCount={query.data.pages.length}
                />
              }
            />
          )
        ) : failed ? (
          <ValueUnavailableRows />
        ) : (
          <ListSkeleton icon />
        )}
      </PageContent>
    </Page>
  )
}

/** 행: 사유 / 해제일 / (가맹점) … 금액 + 상태. 보류한 날은 묶음 제목에 있다. 음수 금액은 뜻을 글로 알린다. */
function HoldRow({ item, showMerchant }: { item: SettlementHold; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  return (
    <ListRow
      icon={HOLD_ICON[item.status]}
      title={t(`settle.hold.${item.reason}`)}
      description={
        item.releaseDate
          ? t('settle.payoutHold.releasedOn', { date: formatMonthDayUnbroken(item.releaseDate, locale) })
          : (item.amount ?? 0) < 0
            ? t('settle.payoutHold.deduct')
            : undefined
      }
      caption={showMerchant ? (item.merchantName ?? item.merchantId) : undefined}
      value={item.amount === undefined ? t('settle.payoutHold.full') : <Amount value={item.amount} />}
      valueDescription={<HoldStatusBadge status={item.status} />}
    />
  )
}

/**
 * 안내 한 줄 + [자세히]. 이 목록이 무엇을 어떻게 묶었는지만 늘 보이고, 지급보류 설명·문의 길은 시트로 연다
 * (목록 위를 5줄 안내가 차지하지 않게). 주 동작이 없는 안내 시트라 하단 버튼을 두지 않는다(X만).
 */
function HoldGuide() {
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Notice>
        <p>{t('settle.payoutHold.notice')}</p>
        <Button
          variant="link"
          size="sm"
          className="-my-1 w-fit px-0"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          {t('settle.payoutHold.more')}
        </Button>
      </Notice>
      <Sheet open={open} onOpenChange={setOpen}>
        <BottomSheetContent>
          <BottomSheetHeader title={t('settle.payoutHold.guideTitle')}>
            <SheetDescription className="sr-only">{t('settle.payoutHold.notice')}</SheetDescription>
          </BottomSheetHeader>
          <div className={SHEET_BODY_CLASS}>
            <div className="flex flex-col gap-3 pb-2 text-base">
              <p>{t('settle.payoutHold.guideBody')}</p>
              <p>{t('settle.payoutHold.guideAction')}</p>
              <ContactLink />
            </div>
          </div>
        </BottomSheetContent>
      </Sheet>
    </>
  )
}

/**
 * 문의 길: 상담 주소가 설정돼 있으면 카카오톡 상담 링크(전체메뉴의 상담 행과 같은 주소·같은 외부 링크 방식), 없으면 전체메뉴 안내 글.
 */
function ContactLink() {
  const t = useT()
  const contactTitle = t('menu.kakaoChannel')
  if (!env.kakaoChannelUrl) return <p>{t('settle.payoutHold.contactMenu', { menu: contactTitle })}</p>
  const guard = (event: MouseEvent) => {
    if (!tryAcquireNavigation()) event.preventDefault()
  }
  return (
    <Button asChild variant="link" size="sm" className="-my-1 w-fit px-0 text-base">
      <a
        href={env.kakaoChannelUrl}
        rel="noreferrer"
        onClick={guard}
        aria-label={t('menu.externalLinkLabel', { title: contactTitle })}
      >
        {contactTitle}
        <Open24Regular className="size-icon-20" aria-hidden />
      </a>
    </Button>
  )
}
