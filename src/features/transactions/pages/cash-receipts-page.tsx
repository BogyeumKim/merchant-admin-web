import { CASH_RECEIPT_STATUSES, useCashReceiptsData, type CashReceiptSummary } from '@/entities/cash-receipt'
import { exceptionBadge, ListBody, useListConditions } from '@/entities/scoped-list'
import { useT } from '@/shared/i18n'
import { formatTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { LIST_KINDS } from '../list/list-kinds'
import { PURPOSE_LABEL, STATUS_BADGE } from '../model/cash-receipt-labels'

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
    status: CASH_RECEIPT_STATUSES.find((value) => value === conditions.status),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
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
 * 행: [식별번호(마스킹) / 용도 · 시각]  [금액 / 취소 배지(취소 건만)]. 모든 행이 같은 2줄 구조가 되도록
 * 용도는 배지가 아닌 보조 줄 글자로 둔다(배지는 상태 하나만: 배지가 둘이면 위치가 행마다 달라지고 시선이 흩어진다).
 */
function CashReceiptRow({ receipt }: { receipt: CashReceiptSummary }) {
  const t = useT()
  const locale = useLocale()
  const status = STATUS_BADGE[receipt.status]

  return (
    <ListRow
      to={`/transactions/cash-receipts/${encodeURIComponent(receipt.id)}`}
      title={<span className="tabular-nums">{receipt.maskedIdentifier}</span>}
      description={
        <MetaLine
          className="tabular-nums"
          items={[t(PURPOSE_LABEL[receipt.purpose]), formatTime(receipt.issuedAt, locale)]}
        />
      }
      value={<Amount value={receipt.amount} canceled={receipt.status === 'canceled'} />}
      // 상태 배지는 예외 상태(취소)에만 붙인다. 발행은 표의 평상 상태라 표시하지 않는다.
      valueDescription={exceptionBadge(KIND, receipt.status, <Badge tone={status.tone}>{t(status.label)}</Badge>)}
    />
  )
}
