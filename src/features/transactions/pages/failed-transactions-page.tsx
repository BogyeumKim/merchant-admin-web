import { CircleX } from 'lucide-react'

import {
  FAILURE_REASON_TEXT,
  fillTemplate,
  InfiniteDayList,
  ListEmpty,
  ListFilterBar,
  PAYMENT_METHOD_ICON,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
  paymentSummary,
  useFailedTransactionsData,
  useListFilters,
  useMerchantOptionsData,
  type FailedTransaction,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { ListRow } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

const FIELDS = { method: PAYMENT_METHODS }

/**
 * `/transactions/failed`: 승인이 거절된 결제 시도. 행 제목은 사장님이 이해할 말로 쓴 사유,
 * 부제에 원래 응답 코드를 함께 둔다(카드사·고객센터 문의용).
 */
export function FailedTransactionsPage() {
  const t = useT()
  const locale = useLocale()
  const filterState = useListFilters(FIELDS)
  const query = useFailedTransactionsData({
    ...filterState.range,
    merchantId: filterState.merchantId,
    method: filterState.values.method,
  })
  const multiMerchant = (useMerchantOptionsData().data?.merchants.length ?? 0) > 1

  const showMerchant = multiMerchant && filterState.merchantId === undefined

  const renderRow = (item: FailedTransaction) => (
    <ListRow
      to={`/transactions/failed/${encodeURIComponent(item.id)}`}
      icon={PAYMENT_METHOD_ICON[item.method]}
      iconLabel={t(PAYMENT_METHOD_LABEL[item.method])}
      title={t(FAILURE_REASON_TEXT[item.reason].title)}
      description={[
        paymentSummary(t, locale, { time: item.attemptedAt, ...item }),
        fillTemplate(t('tx.failed.codeInline'), { code: item.responseCode }),
      ].join(' · ')}
      caption={showMerchant ? item.merchantName : undefined}
      value={<Amount value={item.amount} />}
      valueDescription={<Badge tone="danger">{t('tx.failed.badge')}</Badge>}
    />
  )

  return (
    <Page>
      <PageHeader title={t('menu.failedTransactions')} backTo="/transactions" />
      <PageContent>
        <ListFilterBar
          state={filterState}
          sections={[
            {
              key: 'method',
              label: t('tx.filter.method'),
              options: PAYMENT_METHODS.map((method) => ({ value: method, label: t(PAYMENT_METHOD_LABEL[method]) })),
            },
          ]}
        />
        <Notice>{t('tx.failed.notice')}</Notice>
        <InfiniteDayList
          query={query}
          getTime={(item) => item.attemptedAt}
          getKey={(item) => item.id}
          renderRow={renderRow}
          empty={<ListEmpty icon={CircleX} title={t('tx.failed.empty')} state={filterState} />}
        />
      </PageContent>
    </Page>
  )
}
