import { ReceiptText } from 'lucide-react'

import {
  formatCount,
  InfiniteDayList,
  ListEmpty,
  ListFilterBar,
  PAYMENT_METHOD_ICON,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
  paymentSummary,
  TRANSACTION_STATUS_BADGE,
  TRANSACTION_STATUS_FILTERS,
  useListFilters,
  useMerchantOptionsData,
  useTransactionsData,
  useTransactionSummaryData,
  type Transaction,
  type TransactionFilters,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { ListRow } from '@/shared/ui/list-row'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { TransactionSummaryCard } from '../ui/transaction-summary-card'

const FIELDS = { method: PAYMENT_METHODS, status: TRANSACTION_STATUS_FILTERS }

/** `/transactions/history`: 기간·가맹점·결제수단·상태로 거른 거래를 날짜별로 본다. 위에 필터 결과 전체 합계. */
export function TransactionHistoryPage() {
  const t = useT()
  const locale = useLocale()
  const filterState = useListFilters(FIELDS)
  const filters: TransactionFilters = {
    ...filterState.range,
    merchantId: filterState.merchantId,
    method: filterState.values.method,
    status: filterState.values.status,
  }
  const listQuery = useTransactionsData(filters)
  const summaryQuery = useTransactionSummaryData(filters)
  const multiMerchant = (useMerchantOptionsData().data?.merchants.length ?? 0) > 1
  const days = new Map(summaryQuery.data?.days.map((day) => [day.date, day]))

  // 전체 가맹점을 볼 때만 어느 가맹점 거래인지 셋째 줄에 붙인다.
  const showMerchant = multiMerchant && filterState.merchantId === undefined

  const renderRow = (tx: Transaction) => {
    const badge = TRANSACTION_STATUS_BADGE[tx.status]
    return (
      <ListRow
        to={`/transactions/history/${encodeURIComponent(tx.id)}`}
        icon={PAYMENT_METHOD_ICON[tx.method]}
        iconLabel={t(PAYMENT_METHOD_LABEL[tx.method])}
        title={tx.issuer ?? t(PAYMENT_METHOD_LABEL[tx.method])}
        description={paymentSummary(t, locale, { time: tx.approvedAt, ...tx })}
        caption={showMerchant ? tx.merchantName : undefined}
        value={<Amount value={tx.amount} canceled={tx.status === 'canceled'} />}
        // 승인은 평소 상태라 배지를 달지 않는다(행마다 "승인"이 붙으면 소음). 취소·부분취소만 표시.
        valueDescription={tx.status === 'approved' ? undefined : <Badge tone={badge.tone}>{t(badge.label)}</Badge>}
      />
    )
  }

  return (
    <Page>
      <PageHeader title={t('menu.transactionHistory')} backTo="/transactions" />
      <PageContent>
        <ListFilterBar
          state={filterState}
          sections={[
            {
              key: 'method',
              label: t('tx.filter.method'),
              options: PAYMENT_METHODS.map((method) => ({ value: method, label: t(PAYMENT_METHOD_LABEL[method]) })),
            },
            {
              key: 'status',
              label: t('tx.filter.status'),
              options: [
                { value: 'approved', label: t('tx.status.approved') },
                { value: 'canceled', label: t('tx.filter.statusCanceled') },
              ],
            },
          ]}
        />
        <TransactionSummaryCard query={summaryQuery} />
        <InfiniteDayList
          query={listQuery}
          getTime={(tx) => tx.approvedAt}
          getKey={(tx) => tx.id}
          renderRow={renderRow}
          daySummary={(dateKey) => {
            const day = days.get(dateKey)
            if (!day) return null
            return (
              <>
                {formatCount(t, day.count, locale)} · <Amount value={day.netAmount} />
              </>
            )
          }}
          empty={<ListEmpty icon={ReceiptText} title={t('tx.history.empty')} state={filterState} />}
        />
      </PageContent>
    </Page>
  )
}
