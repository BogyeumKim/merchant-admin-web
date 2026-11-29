import { Undo2 } from 'lucide-react'

import {
  CANCEL_REQUEST_STATUS_BADGE,
  CANCEL_REQUEST_STATUSES,
  fillTemplate,
  formatShortDate,
  InfiniteDayList,
  ListEmpty,
  ListFilterBar,
  PAYMENT_METHOD_ICON,
  PAYMENT_METHOD_LABEL,
  useCancelRequestsData,
  useListFilters,
  useMerchantOptionsData,
  type CancelRequest,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { ListRow } from '@/shared/ui/list-row'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

const FIELDS = { status: CANCEL_REQUEST_STATUSES }

/**
 * `/transactions/cancel-requests`: 가맹점이 보낸 취소 요청의 처리 상태. 요청일 기준으로 묶는다.
 * 새 취소 요청을 만드는 흐름은 범위 밖이다(docs/pending-decisions.md "취소 요청 생성 흐름").
 */
export function CancelRequestsPage() {
  const t = useT()
  const locale = useLocale()
  const filterState = useListFilters(FIELDS)
  const query = useCancelRequestsData({
    ...filterState.range,
    merchantId: filterState.merchantId,
    status: filterState.values.status,
  })
  const multiMerchant = (useMerchantOptionsData().data?.merchants.length ?? 0) > 1

  const showMerchant = multiMerchant && filterState.merchantId === undefined

  const renderRow = (item: CancelRequest) => {
    const badge = CANCEL_REQUEST_STATUS_BADGE[item.status]
    const partial = item.cancelAmount < item.originalAmount
    return (
      <ListRow
        to={`/transactions/cancel-requests/${encodeURIComponent(item.id)}`}
        icon={PAYMENT_METHOD_ICON[item.method]}
        iconLabel={t(PAYMENT_METHOD_LABEL[item.method])}
        title={item.issuer ?? t(PAYMENT_METHOD_LABEL[item.method])}
        // "요청 06:04 · 원거래 11.28": 요청일은 묶음 제목이 알려 주므로 시각만, 원거래는 날짜만.
        description={[
          fillTemplate(t('tx.cancel.requestedInline'), { time: formatTime(item.requestedAt, locale) }),
          fillTemplate(t('tx.cancel.originalInline'), { time: formatShortDate(item.transactionApprovedAt, locale) }),
        ].join(' · ')}
        caption={showMerchant ? item.merchantName : undefined}
        value={<Amount value={item.cancelAmount} />}
        valueDescription={
          // 라벨과 배지는 각각 꺾이지 않게 두고, 자리가 모자라면 묶음째 다음 줄로 내려간다.
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
            {partial && (
              <span className="text-xs whitespace-nowrap text-muted-foreground">{t('tx.cancel.partial')}</span>
            )}
            <Badge tone={badge.tone}>{t(badge.label)}</Badge>
          </span>
        }
      />
    )
  }

  return (
    <Page>
      <PageHeader title={t('menu.cancelRequests')} backTo="/transactions" />
      <PageContent>
        <ListFilterBar
          state={filterState}
          sections={[
            {
              key: 'status',
              label: t('tx.filter.status'),
              options: CANCEL_REQUEST_STATUSES.map((status) => ({
                value: status,
                label: t(CANCEL_REQUEST_STATUS_BADGE[status].label),
              })),
            },
          ]}
        />
        <InfiniteDayList
          query={query}
          getTime={(item) => item.requestedAt}
          getKey={(item) => item.id}
          renderRow={renderRow}
          empty={<ListEmpty icon={Undo2} title={t('tx.cancel.empty')} state={filterState} />}
        />
      </PageContent>
    </Page>
  )
}
