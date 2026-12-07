// 2026-12-06 레퍼런스(토스·SOL·당근) 다듬기 전 화면. 비교용으로만 남기고 어디서도 import하지 않는다.
import { CalendarDays } from 'lucide-react'
import { useSearchParams } from 'react-router'

import { toScopeFilter, useMerchantScope, type ScopeFilter } from '@/entities/merchant'
import { ScopePicker } from '@/entities/scoped-list'
import {
  useSettlementCalendarData,
  useSettlementsData,
  type SettlementCalendarAmounts,
  type SettlementItem,
} from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { todayKey } from '@/shared/lib/date'
import { formatDayHeading, formatYearMonth } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { Card, Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state.legacy-20261207'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton, Skeleton } from '@/shared/ui/skeleton'

import { addMonthKey, currentMonthKey, formatDateRange } from '../lib/settlement-format'
import { DepositMarkLabel, MonthCalendar, type DepositMarkKind } from '../ui/month-calendar.legacy-20261206'
import { PeriodStepper } from '@/shared/ui/period-stepper'
import { DetailRow, DetailRows } from '../ui/detail-rows'
import { SettlementStatusBadge } from '../ui/status-badges'

/** 입금 리포트와 같은 이동 범위: 지난 12개월 ~ 다음 달(입금 예정은 며칠 앞까지만 정해진다). */
const MONTHS_BACK = 12
const MONTHS_AHEAD = 1
const MONTH_PATTERN = /^\d{4}-\d{2}$/
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** 합계 카드 줄 순서. 보류는 있을 때만 보인다. */
const SUMMARY_KINDS: readonly DepositMarkKind[] = ['paid', 'scheduled', 'held']

/**
 * `/settlement/calendar`: [가맹점 범위] → [<] 월 [>] → 월 합계 카드 → 달력 → 고른 날의 입금 내역.
 * 날짜를 누르면 시트 대신 달력 아래에 그날 내역을 보여 준다(토스 비즈니스·사장님플러스 입금 달력과 같은 방식):
 * 달력과 내역을 함께 보며 날짜를 바로 바꿀 수 있고, 내역에서 정산 상세로 갔다 돌아와도 고른 날이 남는다(URL `day`).
 * 범위는 목록 화면과 같은 메모리 store라 정산 내역에서 고른 가맹점이 그대로 이어진다.
 */
export function SettlementCalendarPage() {
  const t = useT()
  const locale = useLocale()
  const [searchParams, setSearchParams] = useSearchParams()
  const { scope: merchantScope } = useMerchantScope()
  const scope = toScopeFilter(merchantScope?.selected ?? null)

  const today = todayKey()
  const thisMonth = currentMonthKey()
  const minMonth = addMonthKey(thisMonth, -MONTHS_BACK)
  const maxMonth = addMonthKey(thisMonth, MONTHS_AHEAD)
  const rawMonth = searchParams.get('month')
  const month =
    rawMonth && MONTH_PATTERN.test(rawMonth) && rawMonth >= minMonth && rawMonth <= maxMonth ? rawMonth : thisMonth

  const { data, error, isPending, isPlaceholderData, refetch } = useSettlementCalendarData({ month, scope })

  // 고른 날: 주소 값(이 달 안일 때만) → 이번 달이면 오늘 → 그 밖에는 그 달 첫 입금일.
  const rawDay = searchParams.get('day')
  const fallbackDay = month === thisMonth ? today : data?.month === month ? (data.days[0]?.date ?? null) : null
  const day = rawDay && DAY_PATTERN.test(rawDay) && rawDay.startsWith(`${month}-`) ? rawDay : fallbackDay

  // 달·날짜를 바꿀 때 히스토리를 쌓지 않는다(뒤로가기가 정산 탭으로 바로 가게).
  const setParams = (next: { month: string; day: string | null }) => {
    const params = new URLSearchParams(searchParams)
    params.set('month', next.month)
    if (next.day) params.set('day', next.day)
    else params.delete('day')
    setSearchParams(params, { replace: true })
  }

  return (
    <Page>
      <PageHeader title={t('menu.settlementCalendar')} backTo="/settlement" />
      <PageContent>
        {/* [가맹점 범위] ... [오늘]. 오늘 버튼은 늘 둔다(1곳 계정이면 범위 버튼이 없어 이 줄이 비지 않게, 누르면 이번 달·오늘로). */}
        <div className="flex flex-wrap items-center gap-2">
          <ScopePicker />
          <Button
            variant="secondary"
            size="sm"
            className="ml-auto min-h-11 rounded-full px-4"
            aria-label={t('settle.cal.todayLabel')}
            onClick={() => setParams({ month: thisMonth, day: today })}
          >
            {t('settle.cal.today')}
          </Button>
        </div>

        <PeriodStepper
          label={formatYearMonth(month, locale)}
          prevLabel={t('settle.report.prevMonth')}
          nextLabel={t('settle.report.nextMonth')}
          canPrev={month > minMonth}
          canNext={month < maxMonth}
          onPrev={() => setParams({ month: addMonthKey(month, -1), day: null })}
          onNext={() => setParams({ month: addMonthKey(month, 1), day: null })}
        />

        {isPending ? (
          <>
            <SummarySkeleton />
            <ListSkeleton rows={5} icon={false} />
          </>
        ) : error ? (
          <Card padding="none">
            <ErrorState error={error} onRetry={() => void refetch()} />
          </Card>
        ) : (
          <div
            aria-busy={isPlaceholderData}
            className={cn('flex flex-col gap-6 transition-opacity', isPlaceholderData && 'opacity-60')}
          >
            <SummaryCard
              title={t('settle.cal.total', { month: formatYearMonth(month, locale) })}
              totals={data.totals}
            />

            <Card padding="none" className="px-1 pt-3 pb-2">
              <MonthCalendar
                month={month}
                today={today}
                selected={day}
                days={data.days}
                label={t('settle.cal.gridLabel', { month: formatYearMonth(month, locale) })}
                onSelect={(date) => setParams({ month, day: date })}
              />
            </Card>
          </div>
        )}

        {day ? (
          <DayDeposits key={day} day={day} scope={scope} />
        ) : (
          !isPending && !error && <p className="px-1 text-sm text-muted-foreground">{t('settle.cal.pickDay')}</p>
        )}

        <Notice>{t('settle.bankNotice')}</Notice>
      </PageContent>
    </Page>
  )
}

/** 달 합계: 전체(큰 금액) 아래 완료·예정·보류. 이름 앞 표시(●○◆)가 달력 범례를 겸한다. */
function SummaryCard({ title, totals }: { title: string; totals: SettlementCalendarAmounts }) {
  return (
    <Card aria-live="polite" aria-atomic>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <Amount size="hero" value={totals.paid + totals.scheduled + totals.held} />
      </div>
      <DetailRows className="gap-2">
        {SUMMARY_KINDS.filter((kind) => kind !== 'held' || totals.held > 0).map((kind) => (
          <DetailRow key={kind} label={<DepositMarkLabel kind={kind} />} value={<Amount value={totals[kind]} />} />
        ))}
      </DetailRows>
    </Card>
  )
}

function SummarySkeleton() {
  return (
    <Card aria-hidden className="gap-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="h-5 w-full" />
    </Card>
  )
}

/**
 * 고른 날의 입금(가맹점별 정산 건). 정산 내역 목록 API를 그날 하루로 불러 쓴다(따로 API를 두지 않음).
 * 행은 정산 내역과 같은 모양이고 누르면 정산 상세로 간다.
 */
function DayDeposits({ day, scope }: { day: string; scope: ScopeFilter | undefined }) {
  const t = useT()
  const locale = useLocale()
  const { scope: merchantScope } = useMerchantScope()
  const query = useSettlementsData({ from: day, to: day, scope })
  // 정산 내역 목록과 같은 기준: 여러 가맹점을 함께 볼 때만 가맹점 이름을 앞에 둔다.
  const showMerchant = (merchantScope?.selectable ?? false) && merchantScope?.selected?.level !== 'mid'
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  const total = query.data?.pages[0]?.total

  return (
    <Section
      title={formatDayHeading(day, locale)}
      action={
        total && total.count > 0 ? (
          <span className="text-sm text-muted-foreground tabular-nums">
            {t('settle.cal.dayCount', { count: total.count })}
          </span>
        ) : undefined
      }
      padding={items.length > 0 ? 'list' : 'none'}
    >
      {!query.data ? (
        query.error ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <ListSkeleton rows={3} icon={false} />
        )
      ) : items.length === 0 ? (
        <EmptyState icon={CalendarDays} title={t('settle.cal.dayEmpty')} />
      ) : (
        <>
          <RowList inset="none">
            {items.map((item) => (
              <li key={item.id}>
                <DepositRow item={item} showMerchant={showMerchant} />
              </li>
            ))}
          </RowList>
          {(query.hasNextPage || query.isFetchNextPageError) && (
            <div className="px-6 pb-2">
              <LoadMoreFooter
                hasNextPage={query.hasNextPage}
                isFetchingNextPage={query.isFetchingNextPage}
                isFetchNextPageError={query.isFetchNextPageError}
                onLoadMore={() => void query.fetchNextPage()}
              />
            </div>
          )}
        </>
      )}
    </Section>
  )
}

function DepositRow({ item, showMerchant }: { item: SettlementItem; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  const sales = t('settle.history.sales', { range: formatDateRange(item.salesFrom, item.salesTo, locale) })
  return (
    <ListRow
      to={`/settlement/history/${item.id}`}
      title={showMerchant ? item.merchantName : sales}
      description={showMerchant ? sales : undefined}
      value={<Amount value={item.amount} />}
      valueDescription={<SettlementStatusBadge status={item.status} depositDate={item.depositDate} />}
    />
  )
}
