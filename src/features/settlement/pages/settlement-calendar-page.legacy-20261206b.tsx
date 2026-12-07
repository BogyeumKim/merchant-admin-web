import { useEffect, useRef, useState } from 'react'
import { CalendarDays } from 'lucide-react'

import { toScopeFilter, useMerchantScope } from '@/entities/merchant'
import { ScopePicker } from '@/entities/scoped-list'
import {
  SETTLEMENT_STATUSES,
  useSettlementCalendarData,
  useSettlementsData,
  type SettlementCalendar,
  type SettlementItem,
} from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { addDays, addMonths, todayKey } from '@/shared/lib/date'
import { formatMonthLabel, formatYearMonth } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card } from '@/shared/ui/card'
import { DayGroupedList, scrollToDateGroup } from '@/shared/ui/day-grouped-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton, Skeleton } from '@/shared/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

import { addMonthKey, currentMonthKey } from '../lib/settlement-format'
import { useRememberedPeriod, type CalendarTab } from '../model/period-store'
import { LINE_TABS_LIST_CLASS, LINE_TABS_TRIGGER_CLASS } from '../ui/line-tabs.legacy-20261207'

import { MonthCalendar } from '../ui/month-calendar'
import { MonthStepper } from '../ui/month-stepper'
import { SettlementRow } from '../ui/settlement-row'

/** 입금 리포트와 같은 이동 범위: 지난 12개월 ~ 이번 달. */
const MONTHS_BACK = 12

const CALENDAR_TABS: readonly CalendarTab[] = ['all', ...SETTLEMENT_STATUSES]

const getTime = (item: SettlementItem) => item.depositDate
const getKey = (item: SettlementItem) => item.id

/** 달의 첫날·마지막 날(입금 예정일까지 보이도록 오늘에서 자르지 않는다). */
const monthBounds = (month: string) => {
  const from = `${month}-01`
  return { from, to: addDays(addMonths(from, 1), -1) }
}

type Amounts = SettlementCalendar['totals']
/** 탭 기준 금액: 전체는 세 상태의 합. 달 합계·그날 합계에 같이 쓴다. */
const amountOf = (amounts: Amounts, tab: CalendarTab) =>
  tab === 'all' ? amounts.paid + amounts.scheduled + amounts.held : amounts[tab]

/**
 * `/settlement/calendar`(토스 소비 화면 방식): [가맹점 범위] → "◀ 12월 ▶" → 주간 달력(⌄로 월 달력)
 * → [전체 | 입금 예정 | 입금 완료 | 보류] 탭 → 탭 기준 달 합계(큰 숫자 하나) → 그 달 입금 목록.
 * - 달력은 탭과 상관없이 그 달 전체 입금을 보여 준다(어느 날 돈이 오가는지 먼저 보고, 탭으로 목록을 거른다).
 * - 보류 탭은 그 달 보류가 있을 때만 보인다(없는 상태를 고를 칸을 두지 않음).
 * - 날짜를 누르면 거르지 않고 아래 목록이 그 날짜 묶음으로 스크롤된다(같은 화면 안 이동, 주소 그대로, 동작 줄이기면 바로).
 *   그날 입금이 없으면 목록에서 그 자리(그보다 이른 날 중 가장 가까운 날)로 간다. 아직 안 불러온 날이면 다음 쪽을 불러 온 뒤 간다.
 * - 불러오기 실패: 배치는 그대로 두고 값 자리만 "-", 합계 카드의 "13:07 기준 ↻" 줄만 "불러오지 못했어요 ↻"로 바뀐다.
 * - 달·탭은 화면 상태(`useRememberedPeriod`): 상세에 갔다 돌아오면 보던 달·탭, 새로 들어오면 이번 달 전체.
 * - 범위는 목록 화면과 같은 메모리 store라 정산 내역에서 고른 가맹점이 그대로 이어진다.
 */
export function SettlementCalendarPage() {
  const t = useT()
  const locale = useLocale()
  const { scope: merchantScope } = useMerchantScope()
  const scope = toScopeFilter(merchantScope?.selected ?? null)
  // 정산 내역 목록과 같은 기준: 여러 가맹점을 함께 볼 때만 가맹점 이름을 줄 이름으로 쓴다.
  const showMerchant = (merchantScope?.selectable ?? false) && merchantScope?.selected?.level !== 'mid'

  const today = todayKey()
  const thisMonth = currentMonthKey()
  const [view, setView] = useRememberedPeriod('calendar', () => ({ month: thisMonth, tab: 'all' }))
  const { month, tab } = view
  const [expanded, setExpanded] = useState(false)
  // 고른 날은 그 달과 함께 둔다: 달을 바꾸면 따로 지우지 않아도 기본 날(아래)로 돌아간다.
  const [picked, setPicked] = useState<{ month: string; date: string } | null>(null)
  const [jump, setJump] = useState<{ date: string; seq: number } | null>(null)

  const calendar = useSettlementCalendarData({ month, scope })
  const calendarData = calendar.data?.month === month ? calendar.data : undefined
  const list = useSettlementsData({ ...monthBounds(month), scope, status: tab === 'all' ? undefined : tab })
  useJumpToDay(jump, list)

  // 고른 날이 없으면: 이번 달은 오늘, 지난 달은 그 달 마지막 입금일(목록 맨 위와 같은 날), 그것도 없으면 1일.
  const focus =
    picked?.month === month
      ? picked.date
      : month === thisMonth
        ? today
        : (calendarData?.days.at(-1)?.date ?? `${month}-01`)
  const monthLabel = formatMonthLabel(month, locale, thisMonth)
  const tabs = CALENDAR_TABS.filter(
    (value) => value !== 'held' || tab === 'held' || (calendarData?.totals.held ?? 0) > 0,
  )

  const select = (date: string) => {
    setPicked({ month, date })
    setExpanded(false)
    setJump((prev) => ({ date, seq: (prev?.seq ?? 0) + 1 }))
  }

  // 달력(합계)과 목록을 한 줄 "13:07 기준 ↻"로 함께 새로 부른다. 다음 쪽 불러오기는 목록 끝(LoadMoreFooter)이 알리므로 빼고 돈다.
  const refresh = () => {
    void calendar.refetch()
    void list.refetch()
  }

  return (
    <Page>
      <PageHeader title={t('menu.settlementCalendar')} backTo="/settlement" />
      <PageContent>
        <ScopePicker />
        <MonthStepper
          month={month}
          minMonth={addMonthKey(thisMonth, -MONTHS_BACK)}
          currentMonth={thisMonth}
          onChange={(next) => setView({ month: next, tab })}
        />

        <Card
          padding="none"
          aria-busy={calendar.isPending || calendar.isPlaceholderData}
          className={cn('px-1 pt-3 pb-1 transition-opacity', calendar.isPlaceholderData && 'opacity-60')}
        >
          {calendar.isPending ? (
            <WeekSkeleton />
          ) : (
            <MonthCalendar
              month={month}
              today={today}
              focus={focus}
              // 실패하면 빈 달력(날짜만)을 그대로 둔다: 칸 자리가 흔들리지 않게.
              days={calendarData?.days ?? []}
              expanded={expanded}
              onExpandedChange={setExpanded}
              onSelect={select}
              onFocusDay={(date) => setPicked({ month, date })}
              label={t('settle.cal.gridLabel', { month: formatYearMonth(month, locale) })}
            />
          )}
        </Card>

        <Tabs
          value={tab}
          onValueChange={(next) => {
            const found = CALENDAR_TABS.find((value) => value === next)
            if (found) setView({ month, tab: found })
          }}
          className="gap-6"
        >
          <TabsList variant="line" aria-label={t('settle.cal.tabs')} className={LINE_TABS_LIST_CLASS}>
            {tabs.map((value) => (
              <TabsTrigger key={value} value={value} className={LINE_TABS_TRIGGER_CLASS}>
                {t(value === 'all' ? 'settle.cal.all' : `settle.cal.${value}`)}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={tab} className="flex flex-col gap-6 text-base">
            <Card aria-live="polite" aria-atomic className="gap-1">
              <p className="text-sm font-medium text-muted-foreground">
                {tab === 'all'
                  ? t('settle.cal.total', { month: monthLabel })
                  : t(`settle.cal.totalOf.${tab}`, { month: monthLabel })}
              </p>
              {calendar.isPending ? (
                <Skeleton className="h-8 w-1/2" />
              ) : calendarData ? (
                <Amount value={amountOf(calendarData.totals, tab)} size="hero" />
              ) : (
                <Amount unavailable size="hero" />
              )}
              <RefreshStatus
                updatedAt={calendar.dataUpdatedAt}
                refreshing={calendar.isFetching || (list.isFetching && !list.isFetchingNextPage)}
                failed={calendar.isError || list.isError}
                onRefresh={refresh}
                className="pt-1"
              />
            </Card>

            <MonthDeposits
              tab={tab}
              monthLabel={monthLabel}
              showMerchant={showMerchant}
              calendar={calendarData}
              query={list}
            />
          </TabsContent>
        </Tabs>

        <Notice>{t('settle.bankNotice')}</Notice>
      </PageContent>
    </Page>
  )
}

/** 첫 로딩: 주간 달력 한 줄 + 범례·펼치기 줄 모양 그대로(데이터가 와도 자리가 흔들리지 않게). */
function WeekSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-1">
      <div className="grid grid-cols-7 gap-y-2 pb-2">
        {Array.from({ length: 7 }, (_, index) => (
          <div key={index} className="flex flex-col items-center gap-2">
            <Skeleton className="h-3 w-3" />
            <Skeleton className="size-7 rounded-full" />
            <Skeleton className="h-3 w-8" />
          </div>
        ))}
      </div>
      <div className="flex min-h-11 items-center pl-3">
        <Skeleton className="h-3 w-40" />
      </div>
    </div>
  )
}

type MonthDepositsProps = {
  tab: CalendarTab
  monthLabel: string
  showMerchant: boolean
  /** 날짜 묶음 머리의 그날 합계(목록을 다 불러오지 않아도 정확한 합). */
  calendar: SettlementCalendar | undefined
  query: ReturnType<typeof useSettlementsData>
}

/**
 * 그 달 입금(가맹점별 정산 건)을 입금일별로 묶은 목록. 정산 내역 목록 API를 그 달 하루~말일·탭 상태로 불러 쓴다(따로 API를 두지 않음).
 * 행은 정산 내역과 같은 모양이고 누르면 정산 상세로 간다.
 */
function MonthDeposits({ tab, monthLabel, showMerchant, calendar, query }: MonthDepositsProps) {
  const t = useT()
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  const dayTotals = new Map(calendar?.days.map((day) => [day.date, amountOf(day, tab)]))

  if (!query.data) {
    return query.isError ? (
      <ValueUnavailableRows />
    ) : (
      <div className="flex flex-col gap-2">
        <Skeleton className="mx-1 mt-2 h-4 w-32" />
        <ListSkeleton rows={3} icon={false} />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <Card padding="none" aria-busy={query.isPlaceholderData} className={cn(query.isPlaceholderData && 'opacity-60')}>
        <EmptyState
          icon={CalendarDays}
          title={
            tab === 'all'
              ? t('settle.cal.empty', { month: monthLabel })
              : t(`settle.cal.emptyOf.${tab}`, { month: monthLabel })
          }
        />
      </Card>
    )
  }

  return (
    <DayGroupedList
      items={items}
      getTime={getTime}
      getKey={getKey}
      renderRow={(item) => <SettlementRow item={item} showMerchant={showMerchant} />}
      daySummary={(dateKey) => {
        const total = dayTotals.get(dateKey)
        return total === undefined ? undefined : <Amount value={total} className="text-sm text-muted-foreground" />
      }}
      busy={query.isPlaceholderData}
      footer={
        <LoadMoreFooter
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          isFetchNextPageError={query.isFetchNextPageError}
          onLoadMore={() => void query.fetchNextPage()}
        />
      }
    />
  )
}

/**
 * 고른 날짜 묶음으로 스크롤한다. 목록은 최근 입금일부터라, 고른 날보다 이른 날이 아직 안 불러졌으면 다음 쪽을 먼저 불러온다.
 * 같은 날을 다시 눌러도 다시 가도록 누를 때마다 번호(`seq`)가 바뀐다. 처리한 번호는 기억해 목록이 갱신돼도 다시 움직이지 않는다.
 * 그리기가 끝난 뒤(effect) 움직여야 달력이 주간으로 접힌 자리에서 정확히 멈춘다.
 */
function useJumpToDay(jump: { date: string; seq: number } | null, query: ReturnType<typeof useSettlementsData>) {
  const handled = useRef(0)
  const { data, isPlaceholderData, hasNextPage, isFetchingNextPage, fetchNextPage } = query

  useEffect(() => {
    // 달·범위·탭을 바꾸는 중(이전 목록을 흐리게 보여 주는 동안)에는 새 목록이 올 때까지 기다린다.
    if (!jump || jump.seq === handled.current || !data || isPlaceholderData) return
    const dates = [...new Set(data.pages.flatMap((page) => page.items.map((item) => item.depositDate)))]
    const oldest = dates.at(-1)
    if (hasNextPage && oldest !== undefined && oldest > jump.date) {
      if (!isFetchingNextPage) void fetchNextPage()
      return
    }
    handled.current = jump.seq
    const target = dates.find((date) => date <= jump.date) ?? oldest
    if (target) scrollToDateGroup(target)
  }, [jump, data, isPlaceholderData, hasNextPage, isFetchingNextPage, fetchNextPage])
}
