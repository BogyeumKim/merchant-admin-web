import { ListBody, useListConditions } from '@/widgets/scoped-list'
import {
  PREPAYMENT_STATUSES,
  usePrepaymentsData,
  usePrepaymentSummaryData,
  type PrepaymentFilters,
  type PrepaymentItem,
} from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { formatTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { ListRow } from '@/shared/ui/list-row'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { SETTLEMENT_LIST_KINDS } from '../list/list-kinds'
import { PREPAYMENT_ICON } from '../lib/status-icon'
import { PrepaymentStatusBadge } from '../ui/status-badges'

const KIND = SETTLEMENT_LIST_KINDS.prepayments

const getTime = (item: PrepaymentItem) => item.requestedAt
const getKey = (item: PrepaymentItem) => item.id

/**
 * `/settlement/prepayments`: 선지급(정산 전에 먼저 받은 돈) 요청 기록. 거래 목록과 같은 틀
 * ([요약 줄 + 필터] → [요청 금액 합계] → 요청일별 목록). 신청은 앱 홈의 신청 카드가 맡는다(docs/pending-decisions.md 25번).
 * 한 줄에 기록의 모든 값이 있어 상세가 없다.
 */
export function PrepaymentsPage() {
  const t = useT()
  const state = useListConditions(KIND)
  const { conditions } = state
  const filters: PrepaymentFilters = {
    ...state.range,
    scope: state.scopeFilter,
    statuses: PREPAYMENT_STATUSES.filter((value) => conditions.statuses.includes(value)),
    sort: conditions.sort,
  }
  const query = usePrepaymentsData(filters)
  const summary = usePrepaymentSummaryData(filters)

  return (
    <Page>
      <PageHeader title={t(KIND.title)} backTo="/settlement" />
      <PageContent>
        <ListBody
          kind={KIND}
          state={state}
          query={query}
          totalQuery={summary}
          getTime={getTime}
          getKey={getKey}
          renderRow={(item, context) => <PrepaymentRow item={item} showMerchant={context.showMerchant} />}
        />
      </PageContent>
    </Page>
  )
}

/** 행: 요청 시각(여러 가맹점이면 가맹점 이름이 먼저) … 금액 + 상태. 실패면 결과 문구를 아래 줄에 둔다. */
function PrepaymentRow({ item, showMerchant }: { item: PrepaymentItem; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  const requested = t('settle.pre.requestedAt', { time: formatTime(item.requestedAt, locale) })
  return (
    <ListRow
      icon={PREPAYMENT_ICON[item.status]}
      title={showMerchant ? (item.merchantName ?? item.merchantId) : requested}
      description={showMerchant ? requested : undefined}
      caption={item.status === 'failed' ? item.resultMessage : undefined}
      value={<Amount value={item.amount} />}
      valueDescription={<PrepaymentStatusBadge status={item.status} />}
    />
  )
}
