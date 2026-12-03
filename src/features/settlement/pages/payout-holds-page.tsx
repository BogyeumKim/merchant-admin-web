import type { MouseEvent } from 'react'
import { ExternalLink } from 'lucide-react'

import { ListBody, useListConditions } from '@/entities/scoped-list'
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
import { ListRow } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import type { Locale } from '@/shared/bridge'

import { formatMonthDay } from '../lib/settlement-format'
import { SETTLEMENT_LIST_KINDS } from '../list/list-kinds'
import { PayoutHoldStatusBadge } from '../ui/status-badges'

const KIND = SETTLEMENT_LIST_KINDS.payoutHolds

// 원래 입금 예정일로 묶는다(정산 내역과 같은 기준이라 두 화면을 맞춰 보기 쉽다).
const getTime = (item: PayoutHoldItem) => item.depositDate
const getKey = (item: PayoutHoldItem) => item.id

/**
 * `/settlement/payout-holds`: [지급보류 안내 + 문의] → 정산 내역과 같은 목록 틀
 * ([요약 줄 + 필터] → [금액 합계] → 원래 입금 예정일별 목록). 행을 누르면 그 정산의 상세로 간다.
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
    status: PAYOUT_HOLD_STATUSES.find((value) => value === conditions.status),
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
  const date = formatMonthDay(item.releaseDate, locale)
  return t(item.status === 'released' ? 'settle.payoutHold.releasedOn' : 'settle.payoutHold.releaseOn', { date })
}

/** 행: 사유 / 해제일 / (가맹점) … 금액 + 상태 배지. 원래 입금 예정일은 묶음 제목에 있다. */
function PayoutHoldRow({ item, showMerchant }: { item: PayoutHoldItem; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  return (
    <ListRow
      to={`/settlement/history/${item.settlementId}`}
      title={t(`settle.hold.${item.reason}`)}
      description={releaseText(item, t, locale)}
      caption={showMerchant ? item.merchantName : undefined}
      value={<Amount value={item.amount} />}
      valueDescription={<PayoutHoldStatusBadge status={item.status} />}
    />
  )
}

/**
 * 지급보류가 무엇이고 무엇을 하면 되는지. 해결은 고객센터가 하므로 문의 길을 함께 둔다:
 * 상담 주소가 설정돼 있으면 카카오톡 상담 링크(전체메뉴의 상담 행과 같은 주소·같은 외부 링크 방식), 없으면 전체메뉴 안내 글.
 */
function HoldGuide() {
  const t = useT()
  const contactTitle = t('menu.kakaoChannel')
  const guard = (event: MouseEvent) => {
    if (!tryAcquireNavigation()) event.preventDefault()
  }
  return (
    <Notice title={t('settle.payoutHold.guideTitle')}>
      <div className="flex flex-col gap-1">
        <p>{t('settle.payoutHold.guideBody')}</p>
        <p>{t('settle.payoutHold.guideAction')}</p>
        {env.kakaoChannelUrl ? (
          <a
            href={env.kakaoChannelUrl}
            rel="noreferrer"
            onClick={guard}
            aria-label={t('menu.externalLinkLabel', { title: contactTitle })}
            className="-my-2 inline-flex min-h-11 w-fit items-center gap-1 font-semibold text-action-text underline-offset-4 outline-none hover:underline"
          >
            {contactTitle}
            <ExternalLink className="size-4" aria-hidden />
          </a>
        ) : (
          <p>{t('settle.payoutHold.contactMenu', { menu: contactTitle })}</p>
        )}
      </div>
    </Notice>
  )
}
