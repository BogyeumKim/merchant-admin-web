import { createContext, use, useEffect, useRef, type ComponentProps } from 'react'
import { ChevronDown24Regular } from '@fluentui/react-icons/headless/svg/chevron-down'
import type { DayButtonProps, WeekProps } from 'react-day-picker'
import { enUS, ko } from 'react-day-picker/locale'

import type { SettlementCalendar } from '@/entities/settlement'
import { useT, type MessageKey } from '@/shared/i18n'
import { calendarDateToKey, dateKeyToCalendarDate } from '@/shared/lib/date'
import { formatCompactApprox, formatDayHeading, formatMonthDay, formatWeekday } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useHideAmounts, useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { Calendar } from '@/shared/ui/calendar'
import { MetaLine } from '@/shared/ui/meta-line'
import { SkeletonInline } from '@/shared/ui/skeleton'
import { ToolIcon } from '@/shared/ui/tool-icon'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

type CalendarDay = SettlementCalendar['days'][number]

/**
 * 날짜 칸 표시 종류. 입금일로 정해지므로 하루에 하나다.
 */
export type DepositMarkKind = CalendarDay['status']

/**
 * 종류마다 모양과 색이 다르다(색만으로 나누지 않음): 완료 = 꽉 찬 원(청록), 예정 = 빈 원(파랑).
 * 색은 이번 달 입금 흐름 막대(`DepositFlowCard`)와 같은 차트 토큰이다.
 * 합계 카드의 이름 앞에도 같은 표시를 둬서 범례를 따로 두지 않는다.
 */
const MARK_CLASS: Record<DepositMarkKind, string> = {
  settled: 'rounded-full bg-chart-3',
  scheduled: 'rounded-full border-2 border-chart-1',
}

/** 칸 안 짧은 금액 색. 예정은 아직 들어오지 않은 돈이라 한 단계 흐리게. */
const AMOUNT_CLASS: Record<DepositMarkKind, string> = {
  settled: 'text-foreground',
  scheduled: 'text-muted-foreground',
}

const MARK_LABEL: Record<DepositMarkKind, MessageKey> = {
  settled: 'settle.cal.settled',
  scheduled: 'settle.cal.scheduled',
}

/** 오늘 칸의 입금예정은 정산 상태 글자와 같이 "오늘 입금 예정"으로 읽는다(아직 들어오지 않은 돈이라 표시는 ○ 그대로). */
const markLabelOf = (kind: DepositMarkKind, isToday: boolean): MessageKey =>
  kind === 'scheduled' && isToday ? 'settle.status.dueToday' : MARK_LABEL[kind]

/** `kind`가 `null`이면 같은 크기의 빈 자리(날짜 칸이 입금 없는 날에도 표시 자리를 지킨다). */
function DepositMark({ kind }: { kind: DepositMarkKind | null }) {
  return <span aria-hidden className={cn('inline-block size-2 shrink-0', kind && MARK_CLASS[kind])} />
}

/** 응답 전 표시 자리(표시와 같은 8px 원을 자리표시 색으로). 글자 칸 안이라 `span`. */
function PendingMark() {
  return <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-muted motion-safe:animate-pulse" />
}

const LEGEND_KINDS: readonly DepositMarkKind[] = ['settled', 'scheduled']

/** 표시 + 이름. 달력 아래 범례에 쓴다. */
export function DepositMarkLabel({ kind }: { kind: DepositMarkKind }) {
  const t = useT()
  return (
    <span className="inline-flex items-center gap-2">
      <DepositMark kind={kind} />
      {t(MARK_LABEL[kind])}
    </span>
  )
}

/** 칸·주 부품이 읽는 값. DayPicker의 부품 자리(`components`)에는 고정된 함수를 넘겨야 칸이 매번 다시 마운트되지 않는다. */
type CellContext = {
  byDate: ReadonlyMap<string, CalendarDay>
  /** 달력 응답 전(칸의 표시·금액 자리를 자리표시로 칠한다). */
  pending: boolean
  preparingFrom: string | undefined
  today: string
  focus: string
  expanded: boolean
  onFocusDay: (date: string) => void
}
const CalendarCellContext = createContext<CellContext>({
  byDate: new Map(),
  pending: false,
  preparingFrom: undefined,
  today: '',
  focus: '',
  expanded: true,
  onFocusDay: () => undefined,
})
/** 이 칸이 든 주가 보이는지(접힌 달력에서 다른 주는 숨긴다). */
const WeekShownContext = createContext(true)

/**
 * 접힌 달력은 고른 날이 든 주 한 줄만 보인다(토스 소비 화면의 주간 줄). 펼치면 모든 주.
 * 다른 주는 지우지 않고 `hidden`으로 숨긴다: DayPicker의 방향키 이동이 그 주로 넘어가면 칸이 알아채고 그 주를 보이게 한다.
 */
function FocusWeek({ week, ...props }: WeekProps) {
  const { focus, expanded } = use(CalendarCellContext)
  const shown = expanded || week.days.some((day) => calendarDateToKey(day.date) === focus)
  return (
    <WeekShownContext value={shown}>
      <tr {...props} hidden={!shown} />
    </WeekShownContext>
  )
}

/** 응답 전 자리표시에 넣는 금액 모양(같은 금액 부품·같은 표기로 그려 글자 폭·줄 높이가 실제와 같다). 더미의 흔한 하루 입금 자릿수. */
const PENDING_AMOUNT = 1_000_000

/**
 * 날짜 칸 = 날짜 + 표시(●완료 ○예정) + 그날 어림 금액 하나(ko "1901만", en "19M").
 * - 칸은 입금이 있든 없든·응답 전이든·못 불러왔든 늘 같은 세 자리(날짜 원 · 표시 8px · 금액 xs 한 줄)를 둔다.
 *   없는 값은 보이지 않는 빈 자리로 높이만 지킨다: 응답이 오거나 실패해도 달력 높이가 그대로라 아래 탭·목록이 움직이지 않는다
 *   (실패 때 칸이 날짜만 남아 1.0배 14px, 큰 글씨 폰 50px 줄었다). 응답 전에는 평일 칸의 두 자리를 자리표시로 칠한다(입금은 평일에 있다).
 * - 어림 금액은 칸 자기 폭(컨테이너 쿼리, rem)이 가장 긴 표기("9999만" 약 2.45rem)에 양옆 틈을 더한 2.75rem 이상일 때만 보인다.
 *   모자라면(좁은 폰·큰 글씨) 표시만 남긴다: 금액이 칸 밖으로 넘쳐 옆 칸 금액과 붙어 읽히는 일("1900.5만3628.2만")이 없게.
 *   그때도 금액은 달력 아래 고른 날 줄(`FocusDayLine`)이 늘 보여 준다.
 * - 칸 폭은 7칸이라 넓힐 수 없다(360px 큰 글씨에서 약 40px). 대신 높이를 최소 56px로 둬(글자가 커지면 같이 늘어난다) 누르는 영역을 채운다.
 *   화면 폭이 아니라 칸 폭으로 재므로 넓은 창·큰 글씨(rem이 커짐)에도 같은 규칙이 맞는다.
 * - 금액 숨기기(prefs)면 표시만 남긴다.
 * - 스크린리더는 "12월 3일 (목), 입금 예정"처럼 읽고 금액은 읽지 않는다(숨기기 설정을 지키고, 정확한 금액은 아래 목록이 읽는다).
 * DayPicker가 넘기는 초점·키보드·누르기 처리(`props`)는 그대로 두고 모양과 이름만 바꾼다.
 */
function DepositDayButton({ day, modifiers, className, ...props }: DayButtonProps) {
  const t = useT()
  const locale = useLocale()
  const hideAmounts = useHideAmounts()
  const { byDate, pending, preparingFrom, today, focus, onFocusDay } = use(CalendarCellContext)
  const weekShown = use(WeekShownContext)
  const ref = useRef<HTMLButtonElement>(null)
  const date = calendarDateToKey(day.date)

  // 방향키로 초점이 이 칸에 오면 DOM 초점을 옮긴다(shadcn CalendarDayButton과 같은 처리).
  // 숨은 주라면 먼저 그 주를 보이게 하고(다시 그려지면) 초점을 옮긴다.
  useEffect(() => {
    if (!modifiers.focused) return
    // preventScroll: 날짜를 누른 뒤 화면이 목록으로 스크롤하는 동안 다시 그려져도 달력으로 끌려 올라가지 않게.
    if (weekShown) ref.current?.focus({ preventScroll: true })
    else onFocusDay(date)
  }, [modifiers.focused, weekShown, onFocusDay, date])

  const preparing = preparingFrom !== undefined && date >= preparingFrom
  const entry = preparing ? undefined : byDate.get(date)
  const mark = entry?.status ?? null
  const isToday = date === today
  const isFocus = date === focus
  const heading = formatDayHeading(date, locale)
  const weekday = day.date.getDay() > 0 && day.date.getDay() < 6
  const placeholder = pending && weekday
  const status = preparing ? 'common.notReady' : mark && markLabelOf(mark, isToday)

  return (
    <button
      {...props}
      ref={ref}
      aria-label={status ? t('settle.cal.dayLabel', { date: heading, status: t(status) }) : heading}
      aria-current={isToday ? 'date' : undefined}
      className={cn(
        className,
        '@container flex min-h-14 w-full flex-col items-center gap-1 rounded-xl py-1.5 transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted',
        isFocus && 'bg-secondary hover:bg-secondary',
      )}
    >
      {/* 한 주가 두 줄로 나뉘면 요일 머리 줄과 어긋나므로 칸이 요일을 말한다(`CALENDAR_CLASS_NAMES.week`). */}
      <span className="hidden text-xs text-muted-foreground @max-[9.5rem]/month:block">
        {formatWeekday(date, locale, 'narrow')}
      </span>
      <span
        className={cn(
          // 원 지름은 28px이되 칸보다 넓어지지 않는다(큰 글씨 360px에서 칸이 원보다 좁아 옆 칸을 덮었다).
          'inline-flex size-[min(1.75rem,100cqw)] items-center justify-center rounded-full text-sm tabular-nums',
          isToday && 'bg-ink font-bold text-card',
          isFocus && !isToday && 'font-bold',
        )}
      >
        {day.date.getDate()}
      </span>
      {placeholder ? <PendingMark /> : <DepositMark kind={mark} />}
      {!hideAmounts && (
        // 금액 자리: 실제 금액과 같은 글자 칸이라 좁은 칸에서 숨는 규칙(@max-[2.75rem])·금액 숨기기를 자리표시·빈 자리도 같이 따른다.
        <span
          className={cn(
            'text-xs tracking-tight whitespace-nowrap tabular-nums @max-[2.75rem]:hidden',
            mark && AMOUNT_CLASS[mark],
          )}
        >
          {placeholder ? (
            <SkeletonInline>{formatCompactApprox(PENDING_AMOUNT, locale)}</SkeletonInline>
          ) : entry ? (
            formatCompactApprox(entry.amount, locale)
          ) : preparing ? (
            '-'
          ) : (
            // 빈 자리도 글자 한 줄 높이를 갖게(빈 칸은 높이가 0이 된다).
            '\u00a0'
          )}
        </span>
      )}
    </button>
  )
}

/**
 * 고른 날 한 줄: "12월 7일 · 입금 예정 2,940,000원". 칸 안 어림 금액은 좁은 칸·큰 글씨에서
 * 숨으므로 고른 날의 정확한 금액은 늘 여기서 읽는다. 금액 숨김은 `Amount`가 따른다.
 * `day`: 입금 없는 날은 `null`("이날은 입금이 없어요"), 달력을 못 불러왔으면 `undefined`(값 자리 "-"),
 * 응답 전이면 `'pending'`(같은 줄에 값 자리만 자리표시, `PendingDayToken`), 정산 준비 중이면 `'preparing'`(값 자리 "-").
 */
function FocusDayLine({
  date,
  isToday,
  day,
}: {
  date: string
  isToday: boolean
  day: CalendarDay | null | undefined | 'pending' | 'preparing'
}) {
  const t = useT()
  const locale = useLocale()
  // 여백은 바깥 칸에 둔다: MetaLine은 자기 상자 밖으로 첫 점을 밀어 잘라내므로 자기에게 여백이 있으면 첫 점이 보인다.
  return (
    <div className="px-3 pt-3">
      <MetaLine
        className="text-sm tabular-nums"
        items={[
          <span key="date" className="font-semibold">
            {formatMonthDay(date, locale)}
          </span>,
          ...(day === 'pending'
            ? [<PendingDayToken key="pending" isToday={isToday} />]
            : day === undefined || day === 'preparing'
              ? [<ValueUnavailable key="unavailable" label={day && t('common.notReady')} />]
              : day === null
                ? [
                    <span key="empty" className="text-muted-foreground">
                      {t('settle.cal.dayEmpty')}
                    </span>,
                  ]
                : [
                    <span key="deposit" className="inline-flex flex-wrap items-center gap-x-1.5">
                      <DepositMark kind={day.status} />
                      <span className="text-muted-foreground">{t(markLabelOf(day.status, isToday))}</span>
                      <Amount value={day.amount} className="font-semibold" />
                    </span>,
                  ]),
        ]}
      />
    </div>
  )
}

/**
 * 달력 응답 전 고른 날 줄의 값 자리: 실제 종류 토큰과 같은 구조(표시 · 이름 · 금액)를 같은 부품으로 그리고 글자만 투명하게 칠한다
 * (`SkeletonInline`). 이름은 정해진 글 그대로, 금액은 실제와 같은 `Amount`(같은 굵기·숫자 폭·금액 숨김)에 흔한 자릿수 값을 넣는다.
 * 글자 폭을 막대 길이(em)로 어림하면 글꼴마다 실제 글자와 몇 px씩 어긋나 칸 끝에서 자리표시만 다음 줄로 꺾였다
 * (411px 실기기 2.0배에서 자리표시만 두 줄 → 응답 뒤 아래가 40px 올라감). 같은 글자를 그리면 어느 글꼴·배율에서도 꺾이는 자리가 같다.
 * 종류는 가장 흔한 것으로 둔다: 오늘이면 입금 예정, 지난날이면 입금 완료(그날 입금이 없거나 다른 자릿수면 응답 뒤 줄 길이가 달라질 수 있다).
 */
function PendingDayToken({ isToday }: { isToday: boolean }) {
  const t = useT()
  return (
    <span aria-hidden className="inline-flex flex-wrap items-center gap-x-1.5">
      <PendingMark />
      <SkeletonInline>{t(markLabelOf(isToday ? 'scheduled' : 'settled', isToday))}</SkeletonInline>
      <SkeletonInline>
        <Amount value={PENDING_AMOUNT} className="font-semibold" />
      </SkeletonInline>
    </span>
  )
}

const CALENDAR_COMPONENTS: ComponentProps<typeof Calendar>['components'] = {
  DayButton: DepositDayButton,
  Week: FocusWeek,
}

/** 원본 Calendar 모양(정사각 칸·가운데 정렬 w-fit)을 이 달력에 맞게 덮는다. 원본 파일은 고치지 않는다. */
const CALENDAR_CLASS_NAMES: ComponentProps<typeof Calendar>['classNames'] = {
  root: '@container/month w-full',
  months: 'flex flex-col',
  month: 'flex w-full flex-col',
  // 달 이름은 위 "◀ 12월 ▶"가 보여 주므로 화면에서는 숨기고 표 이름으로만 남긴다.
  month_caption: 'sr-only',
  month_grid: 'w-full border-collapse',
  weekdays: 'flex @max-[9.5rem]/month:hidden',
  weekday: 'flex-1 pb-1 text-xs font-medium text-muted-foreground select-none',
  // 한 줄 7칸이 두 자리 날짜 폭(약 1.1rem)에 틈을 더한 1.36rem보다 좁으면(좁은 폰·가장 큰 글씨) 숫자가 옆 날짜와 붙는다.
  // 그때는 한 주를 4칸 + 3칸 두 줄로 나눈다. 접힌 달력에서 숨긴 주(`hidden` 속성)는 그대로 숨긴다.
  // 주에 나타나기 효과를 걸지 않는다: 원본 Calendar는 다시 그릴 때마다 칸을 새로 만들어 새로고침에도 전부 깜빡인다.
  week: 'mt-1 flex w-full @max-[9.5rem]/month:[&:not([hidden])]:grid @max-[9.5rem]/month:grid-cols-4',
  day: 'min-w-0 flex-1 p-0 text-center align-top select-none',
  today: '',
  selected: '',
}

type MonthCalendarProps = {
  /** 달 키(`YYYY-MM`) */
  month: string
  today: string
  /** 고른 날(목록이 그 날짜로 스크롤된 날). 접힌 달력은 이 날이 든 주를 보여 준다. */
  focus: string
  /**
   * 입금이 있는 날. 응답 전이면 `'pending'`(평일 칸의 표시·금액 자리와 고른 날 줄의 값 자리만 자리표시),
   * 못 불러왔으면 `undefined`(칸의 두 자리는 빈 자리, 고른 날 줄은 값 자리 "-"). 어느 때나 칸·줄의 자리가 같아 높이가 같다.
   */
  days: readonly CalendarDay[] | undefined | 'pending'
  /** 정산 준비 중이면 이 날부터 금액·표시 대신 "-"(아직 바뀔 값). */
  preparingFrom?: string | undefined
  expanded: boolean
  /** 없으면 접고 펼치는 버튼을 두지 않는다(정산 탭 첫 화면은 늘 펼친 달력). */
  onExpandedChange?: (expanded: boolean) => void
  /** 날짜를 눌렀을 때(필터가 아니라 아래 목록의 그 날짜로 이동). */
  onSelect: (date: string) => void
  /** 접힌 달력에서 방향키로 다른 주의 날짜로 옮겼을 때(그 날을 고른 날로 바꿔 그 주가 보이게, 스크롤은 하지 않는다). */
  onFocusDay: (date: string) => void
  /** 표 이름(예: "2026년 12월 정산 달력") */
  label: string
}

/**
 * 정산 달력(shadcn `Calendar` = react-day-picker, 일요일 시작). 접으면 주간 한 줄, ⌄로 월 달력을 펼친다(토스 소비 화면).
 * 날짜를 누르면 달력은 주간으로 접히고 화면이 아래 목록의 그 날짜로 스크롤한다(사용처). 달 이동은 위 "◀ 12월 ▶"가 맡으므로
 * 달력 자체의 이동 버튼은 숨긴다. 키보드 방향키 이동·초점 관리는 DayPicker가 한다.
 * 첫 로딩도 따로 그린 스켈레톤 없이 이 달력 그대로다(요일·날짜·범례·펼치기는 정해진 것이라 처음부터 실제로, 값 자리만 자리표시):
 * 로딩·응답·실패가 같은 부품이라 높이가 같다.
 */
export function MonthCalendar({
  month,
  today,
  focus,
  days,
  preparingFrom,
  expanded,
  onExpandedChange,
  onSelect,
  onFocusDay,
  label,
}: MonthCalendarProps) {
  const t = useT()
  const locale = useLocale()
  const loaded = days === 'pending' ? undefined : days
  const context: CellContext = {
    byDate: new Map((loaded ?? []).map((day) => [day.date, day])),
    pending: days === 'pending',
    preparingFrom,
    today,
    focus,
    expanded,
    onFocusDay,
  }

  return (
    <CalendarCellContext value={context}>
      <Calendar
        mode="single"
        month={dateKeyToCalendarDate(`${month}-01`)}
        selected={dateKeyToCalendarDate(focus)}
        onDayClick={(date) => onSelect(calendarDateToKey(date))}
        hideNavigation
        disableNavigation
        showOutsideDays={false}
        locale={locale === 'ko' ? ko : enUS}
        labels={{ labelGrid: () => label }}
        components={CALENDAR_COMPONENTS}
        classNames={CALENDAR_CLASS_NAMES}
        className="bg-transparent p-0"
      />
      <FocusDayLine
        date={focus}
        isToday={focus === today}
        day={
          days === 'pending'
            ? days
            : preparingFrom !== undefined && focus >= preparingFrom
              ? 'preparing'
              : loaded && (context.byDate.get(focus) ?? null)
        }
      />
      <div className="mt-1 flex min-h-11 items-center justify-between gap-2 pl-3">
        <CalendarLegend />
        {onExpandedChange && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onExpandedChange(!expanded)}
            aria-expanded={expanded}
            aria-label={t(expanded ? 'settle.cal.collapse' : 'settle.cal.expand')}
            className="text-muted-foreground"
          >
            {/* 도구 아이콘은 무채색 24px(사용자 지시 2026-12-06) */}
            <ToolIcon
              icon={ChevronDown24Regular}
              className="transition-transform duration-200 ease-out group-aria-expanded/button:rotate-180 motion-reduce:transition-none"
            />
          </Button>
        )}
      </div>
    </CalendarCellContext>
  )
}

/** 범례(칸 표시의 뜻). 화면에 보이는 설명일 뿐이라 스크린리더는 칸 이름("입금 예정")으로 읽는다. */
function CalendarLegend() {
  return (
    <p aria-hidden className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {LEGEND_KINDS.map((kind) => (
        <DepositMarkLabel key={kind} kind={kind} />
      ))}
    </p>
  )
}
