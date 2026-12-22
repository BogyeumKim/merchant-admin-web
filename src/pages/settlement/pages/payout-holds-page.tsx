import { useState, type MouseEvent } from 'react'
import { ExternalLink } from 'lucide-react'

import { ListBody, useListConditions } from '@/widgets/scoped-list'
import {
  PAYOUT_HOLD_STATUSES,
  usePayoutHoldsData,
  type PayoutHoldFilters,
  type PayoutHoldItem,
} from '@/entities/settlement'
import { env } from '@/shared/config/env'
import { useT, type Translate } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { BottomSheetContent, BottomSheetHeader, SHEET_BODY_CLASS } from '@/shared/ui/bottom-sheet'
import { Button } from '@/shared/ui/button'
import { ListRow } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { Sheet, SheetDescription } from '@/shared/ui/sheet'

import type { Locale } from '@/shared/bridge'

import { SETTLEMENT_LIST_KINDS } from '../list/list-kinds'
import { formatMonthDayUnbroken } from '../lib/settlement-format'
import { PAYOUT_HOLD_LOOK } from '../lib/status-look'
import { PayoutHoldStatusBadge } from '../ui/status-badges'

const KIND = SETTLEMENT_LIST_KINDS.payoutHolds

// 원래 입금 예정일로 묶는다(정산 내역과 같은 기준이라 두 화면을 맞춰 보기 쉽다).
const getTime = (item: PayoutHoldItem) => item.depositDate
const getKey = (item: PayoutHoldItem) => item.id

/**
 * `/settlement/payout-holds`: [안내 한 줄 + 자세히(시트)] → 정산 내역과 같은 목록 틀
 * ([요약 줄 + 필터] → [금액 합계] → 원래 입금 예정일별 목록). 행을 누르면 그 정산의 상세가 열린다
 * (`/settlement/payout-holds/<정산 id>`, 넓은 창이면 오른쪽 칸).
 * 위험 용어(보류·압류)는 순화하지 않는다(docs/references.md 10절).
 */
export function PayoutHoldsPage() {
  const t = useT()
  const state = useListConditions(KIND)
  const { conditions, range } = state
  const filters: PayoutHoldFilters = {
    from: range.from,
    to: range.to,
    scope: state.scopeFilter,
    statuses: PAYOUT_HOLD_STATUSES.filter((value) => conditions.statuses.includes(value)),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
  }
  const query = usePayoutHoldsData(filters)

  return (
    <Page>
      <PageHeader title={t(KIND.title)} backTo="/settlement" />
      <PageContent>
        <HoldGuide />
        <ListBody
          kind={KIND}
          state={state}
          query={query}
          getTime={getTime}
          getKey={getKey}
          renderRow={(item, context) => <PayoutHoldRow item={item} showMerchant={context.showMerchant} />}
        />
      </PageContent>
    </Page>
  )
}

/** 해제일 줄: 해제됨이면 실제 입금일, 아니면 예정일(없으면 미정). */
function releaseText(item: PayoutHoldItem, t: Translate, locale: Locale): string {
  if (item.releaseDate === null) return t('settle.payoutHold.releaseUnknown')
  const date = formatMonthDayUnbroken(item.releaseDate, locale)
  return t(item.status === 'released' ? 'settle.payoutHold.releasedOn' : 'settle.payoutHold.releaseOn', { date })
}

/** 행: 사유 / 해제일 / (가맹점) … 금액 + 상태 배지. 원래 입금 예정일은 묶음 제목에 있다. */
function PayoutHoldRow({ item, showMerchant }: { item: PayoutHoldItem; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  return (
    <ListRow
      to={`/settlement/payout-holds/${item.settlementId}`}
      icon={PAYOUT_HOLD_LOOK[item.status].icon}
      iconTone={PAYOUT_HOLD_LOOK[item.status].tone}
      chevron={false}
      title={t(`settle.hold.${item.reason}`)}
      description={releaseText(item, t, locale)}
      caption={showMerchant ? item.merchantName : undefined}
      value={<Amount value={item.amount} />}
      valueDescription={<PayoutHoldStatusBadge status={item.status} />}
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
        <ExternalLink aria-hidden />
      </a>
    </Button>
  )
}
