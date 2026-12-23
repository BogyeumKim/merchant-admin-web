import { ListBody, useListConditions } from '@/widgets/scoped-list'
import {
  FAILURE_REASON_TEXT,
  FAILURE_REASONS,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHOD_LOOK,
  PAYMENT_METHODS,
  paymentSummaryItems,
  useFailedTransactionsData,
  type FailedTransaction,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { LIST_KINDS } from '../list/list-kinds'

const KIND = LIST_KINDS.failed

const getTime = (item: FailedTransaction) => item.attemptedAt
const getKey = (item: FailedTransaction) => item.id

/**
 * `/transactions/failed`: 승인이 거절된 결제 시도. 행 제목은 사장님이 이해할 말로 쓴 사유, 보조 줄은
 * "시각 · *끝자리 · 할부"(`MetaLine` 토큰), 여러 가맹점이면 그 아래 가맹점, 오른쪽은 시도 금액. 응답 코드·카드사는 상세에만.
 * 합계 카드는 건수만(돈이 오가지 않음).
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
    reasons: FAILURE_REASONS.filter((value) => conditions.statuses.includes(value)),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
    sort: conditions.sort,
    query: state.search.query,
  })

  // 보조 줄 "22:30 · *1516 · 3개월": 카드면 끝자리만 두고 카드사 이름은 상세에 둔다(좁은 폰에서 할부가 다음 줄로 밀리지 않게).
  // 카드번호가 없는 간편결제만 결제사 이름("샘플페이 A")으로 무엇으로 냈는지 알린다.
  const metaItems = (item: FailedTransaction) =>
    paymentSummaryItems(t, locale, {
      time: item.attemptedAt,
      methodText: item.maskedCardNumber === null ? (item.issuer ?? t(PAYMENT_METHOD_LABEL[item.method])) : undefined,
      ...item,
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
              icon={PAYMENT_METHOD_LOOK[item.method].icon}
              iconTone={PAYMENT_METHOD_LOOK[item.method].tone}
              chevron={false}
              title={t(FAILURE_REASON_TEXT[item.reason].title)}
              description={<MetaLine items={metaItems(item)} />}
              caption={showMerchant ? item.merchantName : undefined}
              // 모든 행이 실패라 "실패" 배지는 소음이고, 문의용 응답 코드는 상세에만 둔다(행을 2줄 × 2열로 유지).
              value={<Amount value={item.amount} />}
            />
          )}
        />
      </PageContent>
    </Page>
  )
}
