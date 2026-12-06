import { useEffect, useRef, useState } from 'react'
import { CalendarDays } from 'lucide-react'

import { toScopeFilter, useMerchantScope, type ScopeFilter } from '@/entities/merchant'
import { ScopePicker } from '@/entities/scoped-list'
import {
  useSettlementCalendarData,
  useSettlementsData,
  type SettlementCalendar,
  type SettlementCalendarAmounts,
  type SettlementItem,
} from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { addDays, addMonths, todayKey } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card } from '@/shared/ui/card'
import { DayGroupedList, scrollToDateGroup } from '@/shared/ui/day-grouped-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton, Skeleton } from '@/shared/ui/skeleton'

import { addMonthKey, currentMonthKey, formatMonth, formatMonthLabel } from '../lib/settlement-format'
import { useRememberedPeriod } from '../model/period-store'
import { DetailRow, DetailRows } from '../ui/detail-rows'
import { DepositMarkLabel, MonthCalendar, type DepositMarkKind } from '../ui/month-calendar'
import { MonthStepper } from '../ui/month-stepper'
import { SettlementRow } from '../ui/settlement-row'

/** 입금 리포트와 같은 이동 범위: 지난 12개월 ~ 이번 달. */
const MONTHS_BACK = 12

/** 합계 카드 줄 순서. 보류는 있을 때만 보인다. */
const SUMMARY_KINDS: readonly DepositMarkKind[] = ['paid', 'scheduled', 'held']

const getTime = (item: SettlementItem) => item.depositDate
const getKey = (item: SettlementItem) => item.id

/** 달의 첫날·마지막 날(입금 예정일까지 보이도록 오늘에서 자르지 않는다). */
const monthBounds = (month: string) => {
  const from = `${month}-01`
  return { from, to: addDays(addMonths(from, 1), -1) }
}

/**
 * `/settlement/calendar`(토스 소비 화면 방식): [가맹점 범위] → "◀ 12월 ▶" → 달 합계 → 주간 달력(⌄로 월 달력) → 그 달 입금 목록.
 * - 날짜를 누르면 거르지 않고 아래 목록이 그 날짜 묶음으로 스크롤된다(같은 화면 안 이동, 주소 그대로, 동작 줄이기면 바로).
 *   그날 입금이 없으면 목록에서 그 자리(그보다 이른 날 중 가장 가까운 날)로 간다. 아직 안 불러온 날이면 다음 쪽을 불러 온 뒤 간다.
 * - 달은 화면 상태(`useRememberedPeriod`): 상세에 갔다 돌아오면 보던 달, 새로 들어오면 이번 달.
 * - 범위는 목록 화면과 같은 메모리 store라 정산 내역에서 고른 가맹점이 그대로 이어진다.
 */
export function SettlementCalendarPage() {
  const t = useT()
  const locale = useLocale()
  const { scope: merchantScope } = useMerchantScope()
  const scope = toScopeFilter(merchantScope?.selected ?? null)

  const today = todayKey()
  const thisMonth = currentMonthKey()
  const [month, setMonth] = useRememberedPeriod('calendar', () => thisMonth)
  const [expanded, setExpanded] = useState(false)
  // 고른 날은 그 달과 함께 둔다: 달을 바꾸면 따로 지우지 않아도 기본 날(아래)로 돌아간다.
  const [picked, setPicked] = useState<{ month: string; date: string } | null>(null)
  const [jump, setJump] = useState<{ date: string; seq: number } | null>(null)

  const calendar = useSettlementCalendarData({ month, scope })
  const calendarData = calendar.data?.month === month ? calendar.data : undefined
  // 고른 날이 없으면: 이번 달은 오늘, 지난 달은 그 달 마지막 입금일(목록 맨 위와 같은 날), 그것도 없으면 1일.
  const focus =
    picked?.month === month
      ? picked.date
      : month === thisMonth
        ? today
        : (calendarData?.days.at(-1)?.date ?? `${month}-01`)
  const monthLabel = formatMonthLabel(month, locale, thisMonth)

  const select = (date: string) => {
    setPicked({ month, date })
    setExpanded(false)
    setJump((prev) => ({ date, seq: (prev?.seq ?? 0) + 1 }))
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
          onChange={setMonth}
        />

        {calendar.isPending ? (
          <CalendarSkeleton />
        ) : calendar.error ? (
          <Card padding="none">
            <ErrorState error={calendar.error} onRetry={() => void calendar.refetch()} />
          </Card>
        ) : (
          <div
            aria-busy={calendar.isPlaceholderData}
            className={cn('flex flex-col gap-6 transition-opacity', calendar.isPlaceholderData && 'opacity-60')}
          >
            <SummaryCard title={t('settle.cal.total', { month: monthLabel })} totals={calendar.data.totals} />
            <Card padding="none" className="px-1 pt-3 pb-1">
              <MonthCalendar
                month={month}
                today={today}
                focus={focus}
                days={calendar.data.days}
                expanded={expanded}
                onExpandedChange={setExpanded}
                onSelect={select}
                onFocusDay={(date) => setPicked({ month, date })}
                label={t('settle.cal.gridLabel', { month: formatMonth(month, locale) })}
              />
            </Card>
          </div>
        )}

        <MonthDeposits month={month} monthLabel={monthLabel} scope={scope} calendar={calendarData} jump={jump} />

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

/** 첫 로딩: 합계 카드 + 주간 달력 한 줄 모양 그대로(데이터가 와도 자리가 흔들리지 않게). */
function CalendarSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-6">
      <Card className="gap-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
      </Card>
      <Card padding="none" className="grid grid-cols-7 gap-y-2 px-1 pt-3 pb-4">
        {Array.from({ length: 7 }, (_, index) => (
          <div key={index} className="flex flex-col items-center gap-2">
            <Skeleton className="h-3 w-3" />
            <Skeleton className="size-7 rounded-full" />
            <Skeleton className="h-3 w-8" />
          </div>
        ))}
      </Card>
    </div>
  )
}

type MonthDepositsProps = {
  month: string
  monthLabel: string
  scope: ScopeFilter | undefined
  /** 날짜 묶음 머리의 그날 합계(목록을 다 불러오지 않아도 정확한 합). */
  calendar: SettlementCalendar | undefined
  jump: { date: string; seq: number } | null
}

/**
 * 그 달 입금(가맹점별 정산 건)을 입금일별로 묶은 목록. 정산 내역 목록 API를 그 달 하루~말일로 불러 쓴다(따로 API를 두지 않음).
 * 행은 정산 내역과 같은 모양이고 누르면 정산 상세로 간다.
 */
function MonthDeposits({ month, monthLabel, scope, calendar, jump }: MonthDepositsProps) {
  const t = useT()
  const { scope: merchantScope } = useMerchantScope()
  const query = useSettlementsData({ ...monthBounds(month), scope })
  // 정산 내역 목록과 같은 기준: 여러 가맹점을 함께 볼 때만 가맹점 이름을 줄 이름으로 쓴다.
  const showMerchant = (merchantScope?.selectable ?? false) && merchantScope?.selected?.level !== 'mid'
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  const dayTotals = new Map(calendar?.days.map((day) => [day.date, day.paid + day.scheduled + day.held]))

  useJumpToDay(jump, query)

  if (!query.data) {
    return query.error ? (
      <Card padding="none">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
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
        <EmptyState icon={CalendarDays} title={t('settle.cal.empty', { month: monthLabel })} />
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
    // 달·범위를 바꾸는 중(이전 목록을 흐리게 보여 주는 동안)에는 새 목록이 올 때까지 기다린다.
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
