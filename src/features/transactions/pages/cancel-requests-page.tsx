import { exceptionBadge, ListBody, useListConditions } from '@/entities/scoped-list'
import {
  CANCEL_REQUEST_STATUS_BADGE,
  CANCEL_REQUEST_STATUSES,
  formatShortDate,
  PAYMENT_METHOD_ICON,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
  useCancelRequestsData,
  type CancelRequest,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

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
    status: CANCEL_REQUEST_STATUSES.find((value) => value === conditions.status),
    method: PAYMENT_METHODS.find((value) => value === conditions.method),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
  })

  const renderRow = (item: CancelRequest, showMerchant: boolean) => {
    const badge = CANCEL_REQUEST_STATUS_BADGE[item.status]
    const partial = item.cancelAmount < item.originalAmount
    return (
      <ListRow
        to={`/transactions/cancel-requests/${encodeURIComponent(item.id)}`}
        icon={PAYMENT_METHOD_ICON[item.method]}
        iconLabel={t(PAYMENT_METHOD_LABEL[item.method])}
        title={item.issuer ?? t(PAYMENT_METHOD_LABEL[item.method])}
        // "요청 06:04 · 원거래 11.28": 요청일은 묶음 제목이 알려 주므로 시각만, 원거래는 날짜만.
        description={
          <MetaLine
            items={[
              t('tx.cancel.requestedInline', { time: formatTime(item.requestedAt, locale) }),
              t('tx.cancel.originalInline', { time: formatShortDate(item.transactionApprovedAt, locale) }),
            ]}
          />
        }
        caption={showMerchant ? item.merchantName : undefined}
        value={<Amount value={item.cancelAmount} />}
        valueDescription={
          // 라벨과 배지는 각각 꺾이지 않게 두고, 자리가 모자라면 묶음째 다음 줄로 내려간다.
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
            {partial && (
              <span className="text-xs whitespace-nowrap text-muted-foreground">{t('tx.cancel.partial')}</span>
            )}
            {exceptionBadge(KIND, item.status, <Badge tone={badge.tone}>{t(badge.label)}</Badge>)}
          </span>
        }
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
