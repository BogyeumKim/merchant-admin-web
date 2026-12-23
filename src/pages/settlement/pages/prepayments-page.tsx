import type { ReactNode } from 'react'

import { ListBody, useListConditions } from '@/widgets/scoped-list'
import {
  PREPAYMENT_STATUSES,
  usePrepaymentsData,
  type PrepaymentFilters,
  type PrepaymentItem,
} from '@/entities/settlement'
import { Message, useT } from '@/shared/i18n'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { SETTLEMENT_LIST_KINDS } from '../list/list-kinds'
import { formatMonthDayUnbroken } from '../lib/settlement-format'
import { PREPAYMENT_LOOK } from '../lib/status-look'
import { PrepaymentStatusBadge } from '../ui/status-badges'

const KIND = SETTLEMENT_LIST_KINDS.prepayments

// 신청일(날짜 키)로 묶는다. 서버 정렬(최근 신청순)과 같은 값.
const getTime = (item: PrepaymentItem) => item.requestedDate
const getKey = (item: PrepaymentItem) => item.id

/**
 * `/settlement/prepayments`: 선지급(정산 전에 먼저 받은 돈)의 신청·지급·상환 현황. 거래 목록과 같은 틀
 * ([요약 줄 + 필터] → [선지급 합계] → 신청일별 목록). 신청은 앱 홈의 신청 카드가 맡는다(docs/pending-decisions.md 25번).
 */
export function PrepaymentsPage() {
  const t = useT()
  const state = useListConditions(KIND)
  const { conditions } = state
  const filters: PrepaymentFilters = {
    ...state.range,
    scope: state.scopeFilter,
    statuses: PREPAYMENT_STATUSES.filter((value) => conditions.statuses.includes(value)),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
  }
  const query = usePrepaymentsData(filters)

  return (
    <Page>
      <PageHeader title={t(KIND.title)} backTo="/settlement" />
      <PageContent>
        <ListBody
          kind={KIND}
          state={state}
          query={query}
          getTime={getTime}
          getKey={getKey}
          renderRow={(item, context) => <PrepaymentRow item={item} showMerchant={context.showMerchant} />}
        />
      </PageContent>
    </Page>
  )
}

/**
 * 행(2줄): 이름 = 상환 진행("12월 9일부터 차감", "3,500,000원 중 1,000,000원 상환" …), 보조 줄 = 이용료 … 선지급 금액 + 상태.
 * 신청일은 날짜 묶음 머리에 있으므로 줄 제목에 다른 날짜(지급일)를 두지 않는다(머리와 제목 날짜가 달라 헷갈렸다). 지급일은 상세에 있다.
 * 여러 가맹점을 함께 보면 이름 = 가맹점, 진행은 보조 줄 앞으로(정산 내역 줄과 같은 규칙).
 */
function PrepaymentRow({ item, showMerchant }: { item: PrepaymentItem; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  const day = (key: string) => formatMonthDayUnbroken(key, locale)

  let progress: ReactNode = t(`settle.pre.status.${item.status}`)
  if (item.status === 'requested') progress = t('settle.pre.waiting')
  else if (item.status === 'paid' && item.nextRepayDate)
    progress = t('settle.pre.repayStarts', { date: day(item.nextRepayDate) })
  else if (item.status === 'repaying')
    progress = (
      <span>
        <Message
          k="settle.pre.repayProgress"
          vars={{ repaid: <Amount value={item.repaidAmount} />, total: <Amount value={item.repayTotal} /> }}
        />
      </span>
    )
  else if (item.repayEndDate) progress = t('settle.pre.repaidOn', { date: day(item.repayEndDate) })

  // span 하나로 감싼다: MetaLine 토큰은 flex라 감싸지 않으면 "이용료"와 금액 사이 공백이 사라진다.
  const fee = (
    <span>
      <Message k="settle.pre.feeLine" vars={{ fee: <Amount value={item.fee} /> }} />
    </span>
  )

  return (
    <ListRow
      to={`/settlement/prepayments/${item.id}`}
      icon={PREPAYMENT_LOOK[item.status].icon}
      iconTone={PREPAYMENT_LOOK[item.status].tone}
      chevron={false}
      title={showMerchant ? item.merchantName : progress}
      description={<MetaLine items={[showMerchant ? progress : null, fee]} />}
      value={<Amount value={item.amount} />}
      valueDescription={<PrepaymentStatusBadge status={item.status} />}
    />
  )
}
