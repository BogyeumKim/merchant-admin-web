import { exceptionBadge, ListBody, useListConditions } from '@/entities/scoped-list'
import {
  FAILURE_REASON_TEXT,
  FAILURE_REASONS,
  PAYMENT_METHOD_ICON,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
  paymentSummaryItems,
  useFailedTransactionsData,
  type FailedTransaction,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { LIST_KINDS } from '../list/list-kinds'

const KIND = LIST_KINDS.failed

const getTime = (item: FailedTransaction) => item.attemptedAt
const getKey = (item: FailedTransaction) => item.id

/**
 * `/transactions/failed`: 승인이 거절된 결제 시도. 행 제목은 사장님이 이해할 말로 쓴 사유,
 * 부제에 원래 응답 코드를 함께 둔다(카드사·고객센터 문의용). 합계 카드는 건수만(돈이 오가지 않음).
 */
export function FailedTransactionsPage() {
  const t = useT()
  const locale = useLocale()
  const state = useListConditions(KIND)
  const { conditions } = state
  const query = useFailedTransactionsData({
    ...state.range,
    scope: state.scopeFilter,
    method: PAYMENT_METHODS.find((value) => value === conditions.method),
    reason: FAILURE_REASONS.find((value) => value === conditions.status),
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
          getTime={getTime}
          getKey={getKey}
          renderRow={(item, { showMerchant }) => (
            <ListRow
              to={`/transactions/failed/${encodeURIComponent(item.id)}`}
              icon={PAYMENT_METHOD_ICON[item.method]}
              iconLabel={t(PAYMENT_METHOD_LABEL[item.method])}
              title={t(FAILURE_REASON_TEXT[item.reason].title)}
              description={
                <MetaLine
                  items={[
                    ...paymentSummaryItems(t, locale, { time: item.attemptedAt, ...item }),
                    t('tx.failed.codeInline', { code: item.responseCode }),
                  ]}
                />
              }
              caption={showMerchant ? item.merchantName : undefined}
              value={<Amount value={item.amount} />}
              // 실패 내역은 모든 행이 예외 상태라 배지를 둔다(표의 plainStatuses가 비어 있음).
              valueDescription={exceptionBadge(KIND, item.reason, <Badge tone="danger">{t('tx.failed.badge')}</Badge>)}
            />
          )}
        />
      </PageContent>
    </Page>
  )
}
