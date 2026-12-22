import { CASH_RECEIPT_STATUSES, useCashReceiptsData, type CashReceiptSummary } from '@/entities/cash-receipt'
import { exceptionBadge, ListBody, useListConditions } from '@/widgets/scoped-list'
import { useT } from '@/shared/i18n'
import { formatTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { StatusMark } from '@/shared/ui/status-mark'

import { LIST_KINDS } from '../list/list-kinds'
import { PURPOSE_LABEL, PURPOSE_LOOK, STATUS_BADGE } from '../model/cash-receipt-labels'

const KIND = LIST_KINDS.cashReceipts

const getIssuedAt = (receipt: CashReceiptSummary) => receipt.issuedAt
const getId = (receipt: CashReceiptSummary) => receipt.id

/**
 * `/transactions/cash-receipts`: 조회 전용(발행 기능 없음, 사용자 결정). 다른 목록과 같은 틀(요약 줄 → 합계 카드 → 날짜별 묶음).
 * 합계는 발행 금액(취소 건은 뺀다). 식별번호는 서버가 마스킹한 값만 받아 그대로 보여준다.
 */
export function CashReceiptsPage() {
  const t = useT()
  const state = useListConditions(KIND)
  const { conditions } = state
  const query = useCashReceiptsData({
    ...state.range,
    scope: state.scopeFilter,
    statuses: CASH_RECEIPT_STATUSES.filter((value) => conditions.statuses.includes(value)),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
    sort: conditions.sort,
    query: state.search.query,
  })

  return (
    <Page>
      <PageHeader title={t(KIND.title)} backTo="/transactions" />
      <PageContent>
        <ListBody
          kind={KIND}
          state={state}
          query={query}
          getTime={getIssuedAt}
          getKey={getId}
          renderRow={(receipt) => <CashReceiptRow receipt={receipt} />}
        />
      </PageContent>
    </Page>
  )
}

/**
 * 행(거래 줄과 같은 2줄 × 2열): [용도(굵게) / 회색 "시각 · 식별번호(마스킹)"]  [금액 / "취소" 배지(취소 건만)].
 * 취소는 금액 앞 "−"와 "취소" 배지로 알린다(색만으로 알리지 않음). 발행은 평상 상태라 쓰지 않는다.
 */
function CashReceiptRow({ receipt }: { receipt: CashReceiptSummary }) {
  const t = useT()
  const locale = useLocale()

  return (
    <ListRow
      to={`/transactions/cash-receipts/${encodeURIComponent(receipt.id)}`}
      icon={PURPOSE_LOOK[receipt.purpose].icon}
      iconTone={PURPOSE_LOOK[receipt.purpose].tone}
      chevron={false}
      title={t(PURPOSE_LABEL[receipt.purpose])}
      description={
        <MetaLine className="tabular-nums" items={[formatTime(receipt.issuedAt, locale), receipt.maskedIdentifier]} />
      }
      value={<Amount value={receipt.amount} canceled={receipt.status === 'canceled'} />}
      valueDescription={exceptionBadge(
        KIND,
        receipt.status,
        <StatusMark label={t(STATUS_BADGE[receipt.status].label)} tone={STATUS_BADGE[receipt.status].tone} />,
      )}
    />
  )
}
