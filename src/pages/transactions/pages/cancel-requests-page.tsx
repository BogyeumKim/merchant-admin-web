import { exceptionBadge, ListBody, useListConditions } from '@/widgets/scoped-list'
import {
  CANCEL_REQUEST_STATUS_BADGE,
  CANCEL_REQUEST_STATUSES,
  formatShortDate,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHOD_LOOK,
  PAYMENT_METHODS,
  useCancelRequestsData,
  type CancelRequest,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { StatusMark } from '@/shared/ui/status-mark'

import { LIST_KINDS } from '../list/list-kinds'

const KIND = LIST_KINDS.cancelRequests

const getTime = (item: CancelRequest) => item.requestedAt
const getKey = (item: CancelRequest) => item.id

/**
 * `/transactions/cancel-requests`: 가맹점이 보낸 취소 요청의 처리 상태. 요청일 기준으로 묶는다.
 * 합계 카드는 건수만(처리 중·거절이 섞여 금액 합이 실제로 빠진 돈이 아님).
 * 새 취소 요청을 만드는 흐름은 범위 밖이다(docs/pending-decisions.md "취소 요청 생성 흐름").
 */
export function CancelRequestsPage() {
  const t = useT()
  const locale = useLocale()
  const state = useListConditions(KIND)
  const { conditions } = state
  const query = useCancelRequestsData({
    ...state.range,
    scope: state.scopeFilter,
    statuses: CANCEL_REQUEST_STATUSES.filter((value) => conditions.statuses.includes(value)),
    method: PAYMENT_METHODS.find((value) => value === conditions.method),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
    sort: conditions.sort,
    query: state.search.query,
  })

  const renderRow = (item: CancelRequest, showMerchant: boolean) => {
    const badge = CANCEL_REQUEST_STATUS_BADGE[item.status]
    const partial = item.cancelAmount < item.originalAmount
    const payer = item.issuer ?? t(PAYMENT_METHOD_LABEL[item.method])
    return (
      <ListRow
        to={`/transactions/cancel-requests/${encodeURIComponent(item.id)}`}
        icon={PAYMENT_METHOD_LOOK[item.method].icon}
        iconTone={PAYMENT_METHOD_LOOK[item.method].tone}
        chevron={false}
        // 거래 줄과 같은 규칙: 여러 가맹점이면 가맹점명, 아니면 카드사.
        title={showMerchant ? item.merchantName : payer}
        // "06:04 요청 · 원거래 11.28 · 부분 취소": 요청일은 묶음 제목이 알려 주므로 시각만, 원거래는 날짜만.
        description={
          <MetaLine
            items={[
              t('tx.cancel.requestedInline', { time: formatTime(item.requestedAt, locale) }),
              showMerchant ? payer : null,
              t('tx.cancel.originalInline', { time: formatShortDate(item.transactionApprovedAt, locale) }),
              partial ? t('tx.cancel.partial') : null,
            ]}
          />
        }
        value={<Amount value={item.cancelAmount} />}
        // 처리 상태가 이 목록의 정보라 모든 행에 상태를 둔다(평상은 회색 글자, 거절만 배지).
        valueDescription={exceptionBadge(KIND, item.status, <StatusMark label={t(badge.label)} tone={badge.tone} />)}
      />
    )
  }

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
          renderRow={(item, { showMerchant }) => renderRow(item, showMerchant)}
        />
      </PageContent>
    </Page>
  )
}
