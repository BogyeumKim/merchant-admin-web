import { useMemo } from 'react'
import { Send } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'

import { FeatureGate } from '@/entities/menu'
import {
  DeliveryNote,
  LINK_STATUSES,
  LinkStatusBadge,
  usePaymentRequestListData,
  type LinkStatus,
  type PaymentRequestChannel,
  type PaymentRequestSummary,
} from '@/entities/payment-request'
import { useT } from '@/shared/i18n'
import { periodRange, PERIOD_PRESETS, type PeriodPreset } from '@/shared/lib/date'
import { formatTime } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { DayGroupedList } from '@/shared/ui/day-grouped-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'

import { CHANNEL_CONFIG, detailPath, requestPath } from '../payment-request/channel'
import { StatusFilterButton } from '../payment-request/status-filter-button'

/** 기본 기간: 1개월. 최대 조회 기간은 서버 제약이 정해지면 맞춘다(docs/pending-decisions.md 8번). */
const DEFAULT_PERIOD: PeriodPreset = 'month'
type StatusFilter = LinkStatus | 'all'
const STATUS_FILTERS: readonly StatusFilter[] = ['all', ...LINK_STATUSES]

const parsePeriod = (value: string | null): PeriodPreset =>
  PERIOD_PRESETS.find((preset) => preset === value) ?? DEFAULT_PERIOD
const getSentAt = (item: PaymentRequestSummary) => item.sentAt
const getId = (item: PaymentRequestSummary) => item.id

const parseStatus = (value: string | null): StatusFilter => STATUS_FILTERS.find((status) => status === value) ?? 'all'

/** `/transactions/sms-history`, `/transactions/kakao-history`. 같은 화면이고 채널만 다르다. */
export function PaymentRequestHistoryPage({ channel }: { channel: PaymentRequestChannel }) {
  const t = useT()
  const config = CHANNEL_CONFIG[channel]
  return (
    <Page>
      <PageHeader title={t(config.historyTitleKey)} backTo="/transactions" />
      <PageContent>
        <FeatureGate feature={config.feature}>
          <HistoryBody channel={channel} />
        </FeatureGate>
      </PageContent>
    </Page>
  )
}

function HistoryBody({ channel }: { channel: PaymentRequestChannel }) {
  const t = useT()
  const locale = useLocale()
  const navigate = useNavigate()
  // 필터는 URL에 둔다: 상세에 갔다가 뒤로 와도 그대로다.
  const [searchParams, setSearchParams] = useSearchParams()
  const period = parsePeriod(searchParams.get('period'))
  const status = parseStatus(searchParams.get('status'))

  const filters = useMemo(
    () => ({ channel, ...periodRange(period), status: status === 'all' ? undefined : status }),
    [channel, period, status],
  )
  const query = usePaymentRequestListData(filters)

  const setParam = (key: 'period' | 'status', value: string, defaultValue: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value === defaultValue) next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true },
    )
  }

  const items = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data])

  return (
    <div className="flex flex-col gap-6">
      {/* 필터는 한 줄: 기간 칩 + 오른쪽 상태 버튼. 큰 글씨에서 넘치면 줄바꿈한다(가로 스크롤 없음). */}
      <div className="flex flex-wrap items-center gap-2">
        <ChipGroup
          label={t('paylink.filter.period')}
          options={PERIOD_PRESETS.map((preset) => ({ value: preset, label: t(`paylink.period.${preset}`) }))}
          value={period}
          onValueChange={(next) => setParam('period', next, DEFAULT_PERIOD)}
          size="compact"
        />
        <div className="ml-auto">
          <StatusFilterButton
            value={status}
            defaultValue="all"
            options={STATUS_FILTERS.map((value) => ({ value, labelKey: `paylink.filter.status.${value}` as const }))}
            onValueChange={(next) => setParam('status', next, 'all')}
          />
        </div>
      </div>

      {query.isPending ? (
        <ListSkeleton rows={5} icon={false} />
      ) : query.isError && items.length === 0 ? (
        <Card padding="none">
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </Card>
      ) : items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={Send}
            title={t('paylink.empty.title')}
            description={
              period === DEFAULT_PERIOD && status === 'all'
                ? t('paylink.empty.description')
                : t('paylink.empty.filtered')
            }
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  if (tryAcquireNavigation()) void navigate(requestPath(channel))
                }}
              >
                {t(CHANNEL_CONFIG[channel].requestTitleKey)}
              </Button>
            }
          />
        </Card>
      ) : (
        // 큰 글씨에서 금액·배지가 제목 아래로 내려가는 처리는 공용 ListRow(컨테이너 쿼리)가 맡는다.
        <DayGroupedList
          items={items}
          getTime={getSentAt}
          getKey={getId}
          busy={query.isPlaceholderData}
          renderRow={(item) => (
            <ListRow
              to={detailPath(channel, item.id)}
              title={item.productName}
              description={
                <span className="flex flex-col gap-1">
                  <span className="tabular-nums">
                    {item.maskedCustomerName} · {item.maskedPhone} · {formatTime(item.sentAt, locale)}
                  </span>
                  <DeliveryNote channel={channel} delivery={item.delivery} />
                </span>
              }
              value={<Amount value={item.amount} />}
              valueDescription={<LinkStatusBadge status={item.linkStatus} />}
            />
          )}
          footer={
            <LoadMoreFooter
              hasNextPage={query.hasNextPage}
              isFetchingNextPage={query.isFetchingNextPage}
              isFetchNextPageError={query.isFetchNextPageError}
              onLoadMore={() => void query.fetchNextPage()}
            />
          }
        />
      )}
    </div>
  )
}
