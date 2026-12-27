import { ListBody, useListConditions } from '@/widgets/scoped-list'
import {
  CARD_ISSUERS,
  cardTitle,
  formatInstallment,
  productText,
  useFailedTransactionsData,
  useFailedTransactionSummaryData,
  type FailedTransaction,
  type FailedTransactionFilters,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { ListRow, RowName } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { LIST_KINDS } from '../list/list-kinds'

const KIND = LIST_KINDS.failed

const getTime = (item: FailedTransaction) => item.attemptedAt
const getKey = (item: FailedTransaction) => item.id

/**
 * `/transactions/failed`: 승인되지 않은 결제 시도. 행 제목은 결제사가 준 결과 문구, 보조 줄은 "시각 · 카드사 *끝자리 · 상품명 · 할부",
 * 여러 가맹점이면 그 아래 가맹점, 오른쪽은 시도 금액. 응답 코드는 상세에만. 합계 카드는 건수만(돈이 오가지 않음).
 */
export function FailedTransactionsPage() {
  const t = useT()
  const locale = useLocale()
  const state = useListConditions(KIND)
  const { conditions } = state
  const filters: FailedTransactionFilters = {
    ...state.range,
    scope: state.scopeFilter,
    cardIssuer: CARD_ISSUERS.find((value) => value === conditions.method),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
    sort: conditions.sort,
    query: state.search.query,
  }
  const query = useFailedTransactionsData(filters)
  const summary = useFailedTransactionSummaryData(filters)

  return (
    <Page pullToRefresh>
      <PageHeader title={t(KIND.title)} backTo="/transactions" />
      <PageContent>
        <ListBody
          kind={KIND}
          state={state}
          query={query}
          totalQuery={summary}
          getTime={getTime}
          getKey={getKey}
          renderRow={(item, { showMerchant }) => {
            const product = productText(t, item)
            return (
              <ListRow
                to={`/transactions/failed/${encodeURIComponent(item.id)}`}
                chevron={false}
                title={item.reasonMessage ?? t('tx.failed.noReason')}
                description={
                  <MetaLine
                    items={[
                      formatTime(item.attemptedAt, locale),
                      cardTitle(t, item),
                      product && <RowName key="product">{product}</RowName>,
                      (item.installmentMonths ?? 0) >= 2 && formatInstallment(t, item.installmentMonths ?? 0, locale),
                    ]}
                  />
                }
                caption={showMerchant ? <RowName>{item.merchantName ?? item.merchantId}</RowName> : undefined}
                // 모든 행이 실패라 "실패" 배지는 소음이다(행을 2줄 × 2열로 유지).
                value={<Amount value={item.amount} />}
              />
            )
          }}
        />
      </PageContent>
    </Page>
  )
}
