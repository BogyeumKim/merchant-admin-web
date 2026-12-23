import { ListBody, useListConditions } from '@/widgets/scoped-list'
import {
  CARD_ISSUERS,
  TRANSACTION_STATUSES,
  useTransactionsData,
  useTransactionSummaryData,
  type Transaction,
  type TransactionFilters,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { LIST_KINDS } from '../list/list-kinds'
import { TransactionRow } from '../ui/transaction-row'

const KIND = LIST_KINDS.history

/** 줄 정렬·날짜 묶음은 마지막 상태 시각(취소되면 취소 시각)이다: 서버 목록 순서와 같은 값. */
const getTime = (tx: Transaction) => tx.transactedAt
const getKey = (tx: Transaction) => tx.transactionId

/**
 * `/transactions/history`: 기간·가맹점 범위·상태(여러 개)·카드사·금액·정렬·검색어로 거른 거래를 날짜별로 본다(서버 거래내역 API).
 * 위 합계 카드는 같은 조건의 별도 합계 API(이 기간 승인 − 취소)다. 금액으로 거르면 합계 API가 그 조건을 받지 않아 합계를 두지 않는다.
 */
export function TransactionHistoryPage() {
  const t = useT()
  const state = useListConditions(KIND)
  const { conditions } = state
  const filters: TransactionFilters = {
    ...state.range,
    scope: state.scopeFilter,
    statuses: TRANSACTION_STATUSES.filter((value) => conditions.statuses.includes(value)),
    cardIssuer: CARD_ISSUERS.find((value) => value === conditions.method),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
    sort: conditions.sort,
    query: state.search.query,
  }
  const query = useTransactionsData(filters)
  const summary = useTransactionSummaryData(filters)
  const byAmount = conditions.min !== null || conditions.max !== null

  return (
    <Page>
      <PageHeader title={t(KIND.title)} backTo="/transactions" />
      <PageContent>
        <ListBody
          kind={KIND}
          state={state}
          query={query}
          totalQuery={byAmount ? null : summary}
          getTime={getTime}
          getKey={getKey}
          renderRow={(tx, { showMerchant }) => <TransactionRow tx={tx} showMerchant={showMerchant} />}
        />
      </PageContent>
    </Page>
  )
}
