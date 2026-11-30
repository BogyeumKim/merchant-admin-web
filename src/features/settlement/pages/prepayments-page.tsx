import type { ReactNode } from 'react'

import { exceptionBadge, ListBody, useListConditions } from '@/entities/scoped-list'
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
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { formatMonthDay } from '../lib/settlement-format'
import { SETTLEMENT_LIST_KINDS } from '../list/list-kinds'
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
    status: PREPAYMENT_STATUSES.find((value) => value === conditions.status),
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

/** 행: 지급(신청)일 / 이용료와 상환 진행 / (가맹점) … 선지급 금액 + 상태(상환완료는 배지 없음). */
function PrepaymentRow({ item, showMerchant }: { item: PrepaymentItem; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  const day = (key: string) => formatMonthDay(key, locale)

  const title = item.paidDate
    ? t('settle.pre.paidOn', { date: day(item.paidDate) })
    : t('settle.pre.requestedOn', { date: day(item.requestedDate) })

  let progress: ReactNode
  if (item.status === 'requested') progress = t('settle.pre.waiting')
  else if (item.status === 'paid' && item.nextRepayDate)
    progress = t('settle.pre.repayStarts', { date: day(item.nextRepayDate) })
  else if (item.status === 'repaying')
    progress = (
      <Message
        k="settle.pre.repayProgress"
        vars={{ repaid: <Amount value={item.repaidAmount} />, total: <Amount value={item.repayTotal} /> }}
      />
    )
  else if (item.repayEndDate) progress = t('settle.pre.repaidOn', { date: day(item.repayEndDate) })

  return (
    <ListRow
      to={`/settlement/prepayments/${item.id}`}
      title={title}
      description={
        <>
          <span className="block">
            <Message k="settle.pre.feeLine" vars={{ fee: <Amount value={item.fee} /> }} />
          </span>
          {progress && <span className="block">{progress}</span>}
        </>
      }
      caption={showMerchant ? item.merchantName : undefined}
      value={<Amount value={item.amount} />}
      valueDescription={exceptionBadge(KIND, item.status, <PrepaymentStatusBadge status={item.status} />)}
    />
  )
}
