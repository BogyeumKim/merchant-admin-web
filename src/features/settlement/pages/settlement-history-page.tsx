import { useEffect, useRef, useState } from 'react'
import {
  useQueryClient,
  type InfiniteData,
  type UseInfiniteQueryResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { Link } from 'react-router'

import { ListBody, useListConditions, type ListConditions } from '@/entities/scoped-list'
import {
  SETTLEMENT_QUERY_KEYS,
  SETTLEMENT_STATUSES,
  useSettlementCalendarData,
  useSettlementHoldsData,
  useSettlementsData,
  type SettlementCalendar,
  type SettlementFilters,
  type SettlementItem,
} from '@/entities/settlement'
import type { CursorPageWithTotal, SortOrder } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { todayKey } from '@/shared/lib/date'
import { formatYearMonth } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { scrollToDateGroup } from '@/shared/ui/day-grouped-list'
import { usePaneLink } from '@/shared/ui/list-detail'
import { Notice } from '@/shared/ui/notice'
import { BELOW_PAGE_HEADER_CLASS, Page, PageContent, PageHeader } from '@/shared/ui/page'
import { SkeletonInline, SkeletonText } from '@/shared/ui/skeleton'
import { Tabs, TabsContent } from '@/shared/ui/tabs'

import { SETTLEMENT_LIST_KINDS } from '../list/list-kinds'
import { addMonthKey, currentMonthKey, latestOpenMonth } from '../lib/settlement-format'
import { LineTabsList, LineTabsTrigger } from '../ui/line-tabs'
import { MonthCalendar, MonthCalendarSkeleton } from '../ui/month-calendar'
import { MonthStepper } from '../ui/month-stepper'
import { SettlementRow } from '../ui/settlement-row'

const KIND = SETTLEMENT_LIST_KINDS.history

/** 입금 리포트와 같은 이전 범위: 지난 12개월부터. 앞쪽 끝은 입금 예정이 있는 달(`latestOpenMonth`). */
const MONTHS_BACK = 12

/**
 * 상태 탭: 전체 + 정산 상태. 고른 탭은 목록 조건의 상태 값 그대로다(시트의 상태와 같은 값, 주소 `status`).
 * 보류 탭도 늘 둔다: 보류 응답(늦게 오거나 실패할 수 있음)에 따라 탭 수가 바뀌면 탭 줄이 다시 나뉘어 튀고, 실패하면 탭이 사라졌다.
 * 보류가 없으면 그 탭은 다른 탭처럼 빈 목록 안내를 보인다.
 */
const ALL = 'all'
const TABS = [ALL, ...SETTLEMENT_STATUSES] as const

// 날짜 키(YYYY-MM-DD)는 그대로 날짜별 묶음 기준이 된다(한국 날짜 0시 이후로 읽힌다).
const getTime = (item: SettlementItem) => item.depositDate
const getKey = (item: SettlementItem) => item.id

type ListQuery = UseInfiniteQueryResult<InfiniteData<CursorPageWithTotal<SettlementItem>>>

/**
 * `/settlement/history`(정산 내역 + 정산 달력을 합친 화면, 2026-12-06 사용자 결정). 예전 `/settlement/calendar`도 이 화면으로 온다.
 * [보류 안내 한 줄] → 월별이면 "◀ 12월 ▶" + 주간 달력(⌄로 월 달력) → [전체 | 입금 예정 | 입금 완료 | 보류] 탭
 * → 요약 라벨 "12월 · 전체 · 최신순 ∨"(시트 하나: 가맹점·기간 월별/직접 설정·상태·정렬·금액, [초기화][조회]) → 합계 카드 → 날짜별 목록.
 * - 틀은 거래 탭과 같은 목록 틀(`ListBody`)이다. 이 화면만의 것은 위 달력과 상태 탭뿐이다.
 * - 기간을 직접 설정하면 달 이동·달력을 내리고 그 기간 목록만 보인다(SOL 조회기간 "기간별", 토스 검색 "기간 선택"처럼
 *   기간을 고른 목록에는 달력이 없다). 시트에서 [월별]로 돌아오면 다시 나온다.
 * - 날짜를 누르면 거르지 않고 아래 목록이 그 날짜 묶음으로 스크롤된다(토스 소비 화면).
 * - 달은 화면 메모리(`useRememberedMonth`), 나머지 조건은 주소 쿼리(목록 틀 규칙). 범위는 메모리 store(앱과 `scope`로 공유).
 * - 상태는 탭이 고른다(`statusInTabs`): 시트·요약 줄에는 상태가 없다. 탭은 스크롤해도 위 바 아래에 붙는다(토스 소비).
 * - 월별 보기의 날짜 머리 오른쪽에 그날 입금 합계(달력 응답, 고른 탭 기준)를 둔다. 금액 조건을 걸면 줄 합과 어긋나므로 빼고,
 *   직접 설정 기간은 달력이 없어 두지 않는다.
 */
export function SettlementHistoryPage() {
  const t = useT()
  const queryClient = useQueryClient()
  const state = useListConditions(KIND)
  const { conditions, range } = state
  const filters: SettlementFilters = {
    from: range.from,
    to: range.to,
    scope: state.scopeFilter,
    status: SETTLEMENT_STATUSES.find((value) => value === conditions.status),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
    sort: conditions.sort,
  }
  const query = useSettlementsData(filters)
  // 달력은 월별 보기에만 부른다. 위 달력과 날짜 머리 합계가 같은 응답을 쓴다.
  const month = conditions.period.type === 'month' ? conditions.period.month : null
  const calendar = useSettlementCalendarData(month ? { month, scope: state.scopeFilter } : null)
  const calendarData = month !== null && calendar.data?.month === month ? calendar.data : undefined
  const daySummary =
    calendarData && conditions.min === null && conditions.max === null
      ? dayTotalOf(calendarData, filters.status)
      : undefined
  const holds = useSettlementHoldsData(state.scopeFilter)
  const holdCount = holds.data?.holds.length

  const apply = (next: Partial<ListConditions>) => state.apply({ ...conditions, ...next })
  const tab = conditions.status ?? ALL

  return (
    <Page>
      <PageHeader title={t(KIND.title)} backTo="/settlement" />
      {/* 날짜를 누르면 그 묶음으로 스크롤한다: 위에 붙은 바(잰 높이 `--page-header-height`, 기본 56)·상태 탭 줄(탭 + 아래 여백 12)·여백(12)만큼 띄워
          머리가 가려지지 않게. 상태 탭 높이는 글자를 따라 커진다(위아래 여백 16 + 밑줄 2 + 본문 한 줄, 최소 44): 200%면 66이라 고정값으로는 머리가 가렸다. */}
      <PageContent className="[&_[data-date-key]]:scroll-mt-[calc(var(--page-header-height,56px)+24px+max(44px,18px+var(--text-base--line-height)))]">
        {/* 첫 로딩: 달·달력·탭·목록은 처음부터 실제 틀로 그리고(값 자리만 자리표시), 보류 안내만 응답을 기다린다.
            안내는 맨 위라 응답 전에 자리를 비워 두면 늦게 온 안내가 아래를 통째로 밀어 냈다(Android 실기기 1.1초에 117px).
            그래서 응답 전에는 같은 상자의 자리표시를 두고, 보류가 있으면 그 자리에 안내가 들어간다(보류가 없거나 못 받았으면 자리를 거둔다).
            보류는 이전 값을 유지하는 쿼리라 범위를 바꿔도 다시 가리지 않는다. */}
        {holds.isPending ? (
          <HoldNoticeSkeleton />
        ) : (
          holdCount !== undefined && holdCount > 0 && <HoldNotice count={holdCount} />
        )}

        {month !== null && (
          <MonthView
            month={month}
            calendar={calendar}
            sort={conditions.sort}
            query={query}
            onMonthChange={(month) => apply({ period: { type: 'month', month } })}
          />
        )}

        <Tabs
          value={tab}
          onValueChange={(next) => {
            if (next === ALL) apply({ status: undefined })
            else if (SETTLEMENT_STATUSES.some((value) => value === next)) apply({ status: next })
          }}
          className="gap-3"
        >
          {/* 위 바(PageHeader) 아래에 붙인다(바 높이를 따른다, `BELOW_PAGE_HEADER_CLASS`): 거래 탭 가맹점 검색과 같은 sticky 방식(바탕을 화면 가장자리까지).
                밑줄 아래 여백 12를 붙는 줄 안(바탕 칠함)에 둔다: 붙은 채로 스크롤하면 날짜 머리가 밑줄에 바로 닿지 않고 섹션 간격(탭 아래 12 + 묶음 사이 12 = 24)이 남는다. */}
          <div className={cn('sticky z-[5] -mx-gutter bg-background px-gutter pb-3', BELOW_PAGE_HEADER_CLASS)}>
            <LineTabsList aria-label={t('settle.cal.tabs')}>
              {TABS.map((value) => (
                <LineTabsTrigger key={value} value={value}>
                  {t(value === ALL ? 'settle.cal.all' : `settle.cal.${value}`)}
                </LineTabsTrigger>
              ))}
            </LineTabsList>
          </div>
          <TabsContent value={tab} className="flex flex-col gap-6 text-base">
            <ListBody
              kind={KIND}
              state={state}
              query={query}
              getTime={getTime}
              getKey={getKey}
              renderRow={(item, context) => <SettlementRow item={item} showMerchant={context.showMerchant} />}
              daySummary={daySummary}
              // "HH:mm 기준 ↻" 하나로 위 달력·보류 안내도 같이 새로 부른다.
              onRefresh={() => {
                void queryClient.invalidateQueries({ queryKey: SETTLEMENT_QUERY_KEYS.calendar })
                void queryClient.invalidateQueries({ queryKey: SETTLEMENT_QUERY_KEYS.holds })
              }}
            />
          </TabsContent>
        </Tabs>
      </PageContent>
    </Page>
  )
}

/**
 * 보류 안내: 풀리지 않은 보류가 있으면 맨 위에 한 줄 링크로 미입금·지급보류 내역 화면에 보낸다(건별 사유·해제일은 그 화면).
 * 위험 용어(보류)는 순화하지 않는다(docs/references.md 10절).
 */
function HoldNotice({ count }: { count: number }) {
  const t = useT()
  const link = usePaneLink('/settlement/payout-holds')
  return (
    <Notice tone="warning" title={t('settle.hold.bannerTitle')}>
      <Button asChild variant="link" size="sm" className="-my-1 w-fit px-0">
        <Link {...link}>{t('settle.hold.viewHolds', { count })}</Link>
      </Button>
    </Notice>
  )
}

/**
 * 보류 응답 전 안내 자리: 같은 `Notice` 상자에 제목·링크 줄(링크 버튼과 같은 inline-flex·최소 44·투명 테두리 1·위아래 -4)을 자리표시로 채운다.
 * 보류 여부를 모르는 동안 경고색을 먼저 보이지 않게 무채색(info) 상자로 둔다(크기는 tone과 무관).
 */
function HoldNoticeSkeleton() {
  const t = useT()
  return (
    // 제목은 정해진 글이라 그 글자 그대로 자리표시로 칠한다(큰 글씨에서 두 줄이 되는 것까지 같게). 링크 글자는 건수를 몰라 막대 한 줄.
    <Notice title={<SkeletonInline>{t('settle.hold.bannerTitle')}</SkeletonInline>}>
      <span aria-hidden className="-my-1 inline-flex min-h-11 items-center border border-transparent py-2">
        <SkeletonText size="sm" className="w-32" />
      </span>
    </Notice>
  )
}

type MonthViewProps = {
  month: string
  /** 그 달 달력(사용처가 불러 날짜 머리 합계와 같이 쓴다). */
  calendar: UseQueryResult<SettlementCalendar>
  sort: SortOrder
  /** 아래 목록(날짜를 누르면 그 묶음으로 스크롤하고, 아직 안 불러온 날이면 다음 쪽을 먼저 부른다). */
  query: ListQuery
  onMonthChange: (month: string) => void
}

/**
 * 월별 보기의 "◀ 12월 ▶" + 달력(토스 소비 화면). 달력은 탭·금액 조건과 상관없이 그 달 전체 입금을 보여 준다
 * (어느 날 돈이 오가는지 먼저 보고, 탭·조건으로 목록을 거른다).
 * - 다음 달 열기: 이번 달과 입금 예정이 있는 가장 늦은 날의 달 중 늦은 쪽까지(`latestOpenMonth`, 서버 값 `scheduledUntil`).
 *   달력을 아직 못 불러왔으면 이번 달까지만 열고 막힌 이유 글자는 숨긴다(값을 모르는 채로 이유를 단정하지 않게).
 * - 불러오기 실패: 빈 달력(날짜만)을 그대로 두고, 실패 알림·다시 부르기는 합계 카드의 "HH:mm 기준 ↻" 줄이 맡는다.
 */
function MonthView({ month, calendar, sort, query, onMonthChange }: MonthViewProps) {
  const t = useT()
  const locale = useLocale()
  const today = todayKey()
  const thisMonth = currentMonthKey()
  const [expanded, setExpanded] = useState(false)
  // 고른 날은 그 달과 함께 둔다: 달을 바꾸면 따로 지우지 않아도 기본 날(아래)로 돌아간다.
  const [picked, setPicked] = useState<{ month: string; date: string } | null>(null)
  const [jump, setJump] = useState<{ date: string; seq: number } | null>(null)

  const calendarData = calendar.data?.month === month ? calendar.data : undefined
  // 달력 첫 응답 전(직접 설정 기간에서 월별로 돌아온 직후 등)은 달력 자리만 스켈레톤으로 둔다(높이가 같다).
  const pending = calendar.isPending
  useJumpToDay(jump, query, sort)

  // 고른 날이 없으면: 이번 달은 오늘, 다른 달은 그 달 마지막 입금일(최신순 목록 맨 위와 같은 날), 그것도 없으면 1일.
  const focus =
    picked?.month === month
      ? picked.date
      : month === thisMonth
        ? today
        : (calendarData?.days.at(-1)?.date ?? `${month}-01`)

  const select = (date: string) => {
    setPicked({ month, date })
    setExpanded(false)
    setJump((prev) => ({ date, seq: (prev?.seq ?? 0) + 1 }))
  }

  return (
    <>
      <MonthStepper
        month={month}
        minMonth={addMonthKey(thisMonth, -MONTHS_BACK)}
        currentMonth={thisMonth}
        maxMonth={latestOpenMonth(thisMonth, calendar.data?.scheduledUntil)}
        nextBlockedNote={calendar.data ? t('settle.period.scheduledMonth') : null}
        onChange={onMonthChange}
      />
      <Card
        padding="none"
        aria-busy={pending || calendar.isPlaceholderData}
        className={cn('px-1 pt-3 pb-1 transition-opacity', calendar.isPlaceholderData && 'opacity-60')}
      >
        {pending ? (
          <MonthCalendarSkeleton focus={focus} today={today} />
        ) : (
          <MonthCalendar
            month={month}
            today={today}
            focus={focus}
            // 실패하면 빈 달력(날짜만)을 그대로 둔다: 칸 자리가 흔들리지 않게(고른 날 줄은 값 자리만 "-").
            days={calendarData?.days}
            expanded={expanded}
            onExpandedChange={setExpanded}
            onSelect={select}
            onFocusDay={(date) => setPicked({ month, date })}
            label={t('settle.cal.gridLabel', { month: formatYearMonth(month, locale) })}
          />
        )}
      </Card>
    </>
  )
}

/**
 * 날짜 머리 오른쪽 합계: 그날 입금(달력 응답)을 고른 탭 기준으로. 전체면 완료 + 예정 + 보류(합계 카드와 같은 기준).
 * 금액 숨김은 `Amount`가 따른다.
 */
function dayTotalOf(calendar: SettlementCalendar, status: SettlementFilters['status']) {
  const byDate = new Map(calendar.days.map((day) => [day.date, day]))
  return (dateKey: string) => {
    const day = byDate.get(dateKey)
    if (!day) return null
    return <Amount value={status ? day[status] : day.paid + day.scheduled + day.held} />
  }
}

/**
 * 고른 날짜 묶음으로 스크롤한다. 목록이 그 날짜에 아직 닿지 않았으면(최신순이면 더 이른 날, 오래된순이면 더 늦은 날이 안 불러짐)
 * 다음 쪽을 먼저 불러온다. 그날 입금이 없으면 목록 순서에서 그 자리(최신순은 그보다 이른 날 중 가장 가까운 날)로 간다.
 * 같은 날을 다시 눌러도 다시 가도록 누를 때마다 번호(`seq`)가 바뀐다. 처리한 번호는 기억해 목록이 갱신돼도 다시 움직이지 않는다.
 * 그리기가 끝난 뒤(effect) 움직여야 달력이 주간으로 접힌 자리에서 정확히 멈춘다.
 */
function useJumpToDay(jump: { date: string; seq: number } | null, query: ListQuery, sort: SortOrder) {
  const handled = useRef(0)
  const { data, isPlaceholderData, hasNextPage, isFetchingNextPage, fetchNextPage } = query

  useEffect(() => {
    // 달·범위·탭을 바꾸는 중(이전 목록을 흐리게 보여 주는 동안)에는 새 목록이 올 때까지 기다린다.
    if (!jump || jump.seq === handled.current || !data || isPlaceholderData) return
    // 목록 순서로 고른 날에 닿았는지(그날이거나 지나쳤는지).
    const reached = (date: string) => (sort === 'latest' ? date <= jump.date : date >= jump.date)
    const dates = [...new Set(data.pages.flatMap((page) => page.items.map((item) => item.depositDate)))]
    const last = dates.at(-1)
    if (hasNextPage && last !== undefined && !reached(last)) {
      if (!isFetchingNextPage) void fetchNextPage()
      return
    }
    handled.current = jump.seq
    const target = dates.find(reached) ?? last
    if (target) scrollToDateGroup(target)
  }, [jump, sort, data, isPlaceholderData, hasNextPage, isFetchingNextPage, fetchNextPage])
}
