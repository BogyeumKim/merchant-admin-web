import { ListBody, useListConditions } from '@/entities/scoped-list'
import {
  PAYMENT_METHODS,
  TRANSACTION_STATUS_FILTERS,
  useTransactionsData,
  type Transaction,
  type TransactionFilters,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { LIST_KINDS } from '../list/list-kinds'
import { TransactionRow } from '../ui/transaction-row'

const KIND = LIST_KINDS.history

const getTime = (tx: Transaction) => tx.approvedAt
const getKey = (tx: Transaction) => tx.id

/** `/transactions/history`: 기간·가맹점 범위·상태·결제수단·금액·정렬·검색어로 거른 거래를 날짜별로 본다. 위에 조건 전체 합계. */
export function TransactionHistoryPage() {
  const t = useT()
  const state = useListConditions(KIND)
  const { conditions } = state
  const filters: TransactionFilters = {
    ...state.range,
    scope: state.scopeFilter,
    method: PAYMENT_METHODS.find((value) => value === conditions.method),
    status: TRANSACTION_STATUS_FILTERS.find((value) => value === conditions.status),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
    sort: conditions.sort,
    query: state.search.query,
  }
  const query = useTransactionsData(filters)

  return (
    <Page>
      <PageHeader title={t(KIND.title)} backTo="/transactions" />
      <PageContent>
        <ListBody
          kind={KIND}
          state={state}
          query={query}
          getTime={getTime}
          getKey={getKey}
          renderRow={(tx, { showMerchant }) => <TransactionRow tx={tx} showMerchant={showMerchant} />}
        />
      </PageContent>
    </Page>
  )
}
