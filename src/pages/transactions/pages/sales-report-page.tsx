import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'

import { toScopeFilter, useMerchantScope } from '@/entities/merchant'
import { PAY_TYPE_LABEL, PAY_TYPES, type PayType } from '@/entities/transaction'
import {
  cumulative,
  daysOf,
  peakIndex,
  previousPeriod,
  REPORT_MAX_BACK,
  REPORT_UNITS,
  reportPeriod,
  isOngoing,
  salesChange,
  useSalesReportData,
  type ReportUnit,
  type SalesChange,
  type SalesReport,
} from '@/entities/sales-report'
import { dataBarVerticalAscendingIcon } from '@/shared/ui/color-icons'
import { ScopePicker } from '@/widgets/scoped-list'
import { Message, useT, type Translate } from '@/shared/i18n'
import type { Locale } from '@/shared/bridge'
import { addDays, todayKey } from '@/shared/lib/date'
import { formatMonthDay, formatMonthName, formatWeekday, formatYearMonth } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount, Percent } from '@/shared/ui/amount'
import { Card, CardGrid } from '@/shared/ui/card'
import {
  BarChart,
  ChartCard,
  ChartCardSkeleton,
  ChartLegend,
  LineChart,
  SHARE_TONES,
  ShareChart,
  useAmountFormat,
  type ChartFormat,
} from '@/shared/ui/chart'
import { ChipGroup } from '@/shared/ui/chip-group'
import { EmptyState } from '@/shared/ui/empty-state'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { PeriodPickerSheet, type PeriodPickerGroup } from '@/shared/ui/period-picker-sheet'
import { PeriodStepper } from '@/shared/ui/period-stepper'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { SkeletonText } from '@/shared/ui/skeleton'

import { ChangeLine } from '../ui/change-line'
import { MerchantRanking } from '../ui/merchant-ranking'

/** 요일 눈금을 만들 기준 월요일(어느 월요일이든 같다). */
const REFERENCE_MONDAY = '2024-01-01'
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const WEEKDAYS = Array.from({ length: 7 }, (_, index) => index)

/** 단위별 차이는 표 값으로만 둔다(화면 안에서 단위로 분기하지 않게). */
const UNIT_TEXT = {
  week: {
    prev: 'report.prev.week',
    next: 'report.next.week',
    current: 'report.period.thisWeek',
    last: 'report.period.lastWeek',
    compareTitle: 'report.compare.title.week',
  },
  month: {
    prev: 'report.prev.month',
    next: 'report.next.month',
    current: 'report.period.thisMonth',
    last: 'report.period.lastMonth',
    compareTitle: 'report.compare.title.month',
  },
} as const satisfies Record<ReportUnit, Record<string, string>>

/** 기간 이름: 이번 주·지난주·"11월 17일 주" / 이번 달·지난달·"2026년 9월". */
function periodName(t: Translate, locale: Locale, unit: ReportUnit, offset: number, from: string): string {
  if (offset === 0) return t(UNIT_TEXT[unit].current)
  if (offset === -1) return t(UNIT_TEXT[unit].last)
  return unit === 'week'
    ? t('report.period.weekOf', { date: formatMonthDay(from, locale) })
    : formatYearMonth(from, locale)
}

/** 기간 넘기기 가운데 글자: 주는 날짜 범위, 달은 "2026년 12월". */
function stepperLabel(t: Translate, locale: Locale, unit: ReportUnit, from: string, to: string): string {
  if (unit === 'month') return formatYearMonth(from, locale)
  return t('report.range', { from: formatMonthDay(from, locale), to: formatMonthDay(to, locale) })
}

/** `YYYY-MM…` → 달 번호(연*12 + 월). 두 달 사이 거리(offset)를 구할 때만 쓴다. */
const monthIndex = (key: string) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1

/**
 * 월 선택 시트 칸: 최근 연도부터 연도마다 1~12월, 볼 수 있는 달(이번 달 ~ `REPORT_MAX_BACK`달 전) 밖은 흐리게.
 * 정산 탭 `MonthStepper`와 같은 격자(`PeriodPickerSheet`)라 탭을 오가도 고르는 방법이 같다.
 */
function monthGroups(t: Translate, locale: Locale, today: string): PeriodPickerGroup[] {
  const latest = monthIndex(today)
  const earliest = latest - REPORT_MAX_BACK
  const groups: PeriodPickerGroup[] = []
  for (let year = Math.floor(latest / 12); year >= Math.floor(earliest / 12); year -= 1) {
    groups.push({
      label: t('report.pickYear', { year }),
      options: Array.from({ length: 12 }, (_, index) => {
        const key = `${year}-${String(index + 1).padStart(2, '0')}`
        const position = year * 12 + index
        return {
          value: key,
          label: formatMonthName(key, locale, 'short'),
          disabled: position < earliest || position > latest,
        }
      }),
    })
  }
  return groups
}

/**
 * `/transactions/sales-report`: 매출 리포트(차트 메뉴 1호).
 * [범위] [주간|월간] [< 기간 >](넓으면 한 줄) → 격자(합계·증감 카드 + "HH:mm 기준 ↻" / 최근 7일 / 결제 유형별 / 시간대별 / 요일별(월간만) / 전 기간 비교) → 기준 안내.
 * 월간은 가운데 달을 누르면 월 선택 시트가 열린다(정산 "◀ 12월 ▶"과 같음). 주간은 시트를 두지 않는다: 주 이름(날짜 범위)이 길어
 * 시트의 4.5rem 칸에 들어가지 않고, 볼 수 있는 주가 13개뿐이라 ◀▶로 충분하다.
 * 기간은 URL에 두지 않고 화면 안 상태로만 둔다. 예외는 처음 단위 하나: "이번 달 매출"에서 열면(앱 홈·거래 탭 카드) `?period=month`로
 * 이번 달부터 보여 줘 금액이 이어진다. 없거나 다른 값이면 이번 주. 화면 안에서 바꾼 단위는 주소에 쓰지 않는다.
 * 이미 열려 있어도 앱이 다시 열면 화면을 새로 그리므로(`RootLayout`) 처음 값만 읽으면 된다.
 * 범위는 목록과 같은 메모리 store(`ScopePicker`)라 거래·정산 목록에서 고른 범위가 그대로 적용된다.
 * 펼친 폴더블(`CardGrid` 2칸)은 대시보드 표준 배치: 합계 카드가 맨 위 전체 폭, 높이가 비슷한 막대 차트가 둘씩(최근 7일·결제 유형, 시간대·요일)
 * 나란히, 누적 비교 선 차트는 아래 전체 폭. 짧은 합계 카드를 차트 옆에 두면 큰 빈칸이 생기고, 선 차트는 짝이 없어서다.
 * 폰이나 글씨가 커져 격자가 한 칸이면 한 열(`col-span-full`은 한 칸이면 아무것도 바꾸지 않는다).
 */
export function SalesReportPage() {
  const t = useT()
  const locale = useLocale()
  const [searchParams] = useSearchParams()
  const [unit, setUnit] = useState<ReportUnit>(searchParams.get('period') === 'month' ? 'month' : 'week')
  const [offset, setOffset] = useState(0)
  const [pickerOpen, setPickerOpen] = useState(false)
  const { scope } = useMerchantScope()

  const today = todayKey()
  const period = reportPeriod(unit, offset, today)
  const scopeFilter = toScopeFilter(scope?.selected ?? null)
  const query = useSalesReportData({ unit, from: period.from, scope: scopeFilter })
  const name = periodName(t, locale, unit, offset, period.from)
  const refresh = (
    <RefreshStatus
      updatedAt={query.dataUpdatedAt}
      refreshing={query.isFetching}
      failed={query.error}
      onRefresh={() => query.refetch()}
    />
  )

  return (
    <Page pullToRefresh>
      <PageHeader title={t('menu.salesReport')} backTo="/transactions" />
      <PageContent>
        {/*
          넓은 창(펼친 폴더블)에서는 범위·단위·기간을 한 줄에 둔다. 기간 넘기기는 최대 24rem이라 ◀와 ▶가 창 끝까지 벌어지지 않고,
          폰·큰 글씨처럼 자리가 모자라면 다음 줄로 내려가 그 줄을 채운다(폭 기준은 rem, 화면 폭으로 분기하지 않음).
        */}
        <div className="flex flex-wrap items-center gap-3">
          <ScopePicker />
          <ChipGroup<ReportUnit>
            label={t('report.unit')}
            options={REPORT_UNITS.map((value) => ({ value, label: t(`report.unit.${value}`) }))}
            value={unit}
            onValueChange={(value) => {
              setUnit(value)
              setOffset(0)
            }}
          />
          <div className="max-w-sm min-w-0 flex-[1_1_18rem]">
            <PeriodStepper
              label={stepperLabel(t, locale, unit, period.from, period.to)}
              prevLabel={t(UNIT_TEXT[unit].prev)}
              nextLabel={t(UNIT_TEXT[unit].next)}
              canPrev={offset > -REPORT_MAX_BACK}
              canNext={offset < 0}
              onPrev={() => setOffset(offset - 1)}
              onNext={() => setOffset(offset + 1)}
              onPick={unit === 'month' ? () => setPickerOpen(true) : undefined}
              pickerLabel={t('report.pickMonthLabel', { period: formatYearMonth(period.from, locale) })}
            />
          </div>
        </div>
        <PeriodPickerSheet
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          title={t('report.pickMonth')}
          description={t('report.pickHint')}
          groups={monthGroups(t, locale, today)}
          value={period.from.slice(0, 7)}
          onSelect={(month) => {
            setPickerOpen(false)
            setOffset(monthIndex(month) - monthIndex(today))
          }}
        />

        {/*
          로딩·오류 때도 격자를 둔다: 격자가 빠지면 `Page` 폭 상한이 바뀌어 넓은 화면에서 내용 폭이 튄다.
          실패해도 배치를 바꾸지 않는다(배너·[다시 시도] 버튼 없음): 합계 카드 값만 "-", 그 카드의 "HH:mm 기준 ↻" 줄이
          "불러오지 못했어요 ↻"가 된다.
        */}
        {query.data ? (
          <ReportBody
            report={query.data}
            periodName={name}
            offset={offset}
            busy={query.isPlaceholderData}
            refresh={refresh}
          />
        ) : (
          <CardGrid>
            {query.isError ? (
              <SummaryCard periodName={name} total={<Amount unavailable size="hero" />} refresh={refresh} />
            ) : (
              <>
                {/*
                  합계 카드와 같은 글자 줄(이름 sm → hero 금액 → 건수 base → 증감 sm → 오늘 기준 sm → "HH:mm 기준 ↻").
                  맨 아래 줄은 ↻ 버튼(44, 위아래 -10)이 줄을 24로 받친다.
                */}
                <Card role="status" className="col-span-full gap-1">
                  <span className="sr-only">{t('common.loading')}</span>
                  <SkeletonText size="sm" className="w-24" />
                  <div className="flex flex-wrap items-end gap-x-6 gap-y-1">
                    <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
                      <SkeletonText size="3xl" className="w-4/5 leading-tight" />
                      <SkeletonText className="w-16" />
                    </div>
                    <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
                      <SkeletonText size="sm" className="w-4/5" />
                      <SkeletonText size="sm" className="w-1/2" />
                      <div className="flex min-h-6 items-center">
                        <SkeletonText size="sm" className="w-28" />
                      </div>
                    </div>
                  </div>
                </Card>
                {/* 늘 오는 첫 줄 차트 둘(최근 7일·결제 유형, 넓으면 나란히) 자리: 데이터가 오면 그 자리에 그대로 들어간다. */}
                <ChartCardSkeleton />
                <ChartCardSkeleton />
              </>
            )}
          </CardGrid>
        )}

        {/* 가맹점 하나만 볼 때는 순위가 뜻이 없다(한 곳 계정은 서버도 403). */}
        {scope?.selectable && scopeFilter?.level !== 'mid' && <MerchantRanking scope={scopeFilter} />}

        <Notice>{t('report.basis')}</Notice>
      </PageContent>
    </Page>
  )
}

/**
 * 합계 카드: [합계·건수 | 증감·기준 시각]. 넓으면 나란히, 좁으면 위아래(카드 자기 폭).
 * 값 묶음만 알림 영역이다("HH:mm 기준 ↻" 줄은 자기 알림 영역이 있어 함께 두면 두 번 읽힌다).
 */
function SummaryCard({
  periodName: name,
  total,
  change,
  refresh,
}: {
  periodName: string
  total: ReactNode
  change?: ReactNode
  refresh: ReactNode
}) {
  const t = useT()
  return (
    <Card className="col-span-full gap-1">
      <p className="text-sm font-medium text-muted-foreground">{t('report.total', { period: name })}</p>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-1">
        <div aria-live="polite" aria-atomic className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
          {total}
        </div>
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
          <div aria-live="polite" aria-atomic className="flex flex-col gap-1 empty:hidden">
            {change}
          </div>
          {refresh}
        </div>
      </div>
    </Card>
  )
}

type ReportBodyProps = {
  report: SalesReport
  periodName: string
  offset: number
  busy: boolean
  /** 합계 카드 맨 아래 "HH:mm 기준 ↻" 줄 */
  refresh: ReactNode
}

function ReportBody({ report, periodName: name, offset, busy, refresh }: ReportBodyProps) {
  const t = useT()
  const format = useAmountFormat()
  const partial = isOngoing(report, todayKey())
  const basis = t(`report.compareWith.${report.unit}.${partial ? 'partial' : 'full'}`)
  const change = salesChange(report)
  // 기간이 바뀌면 차트의 고른 칸(읽기 줄)을 처음으로 되돌린다.
  const chartKey = `${report.unit}:${report.from}`
  // 요일별 하루 평균은 월간만: 주간은 요일마다 하루뿐이라 평균이 곧 그날 매출이고, 지난 주를 보면 "최근 7일"과 같은 막대가 된다.
  // 주간에는 짝이 없는 시간대 차트가 한 줄을 다 쓴다(24칸이라 넓을수록 읽기 쉽다).
  const showWeekday = report.unit === 'month'

  return (
    <CardGrid aria-busy={busy} className={cn('transition-opacity motion-reduce:transition-none', busy && 'opacity-60')}>
      <SummaryCard
        periodName={name}
        total={
          <>
            <Amount size="hero" value={report.total} />
            <p className="text-base font-semibold tabular-nums">{t('tx.count', { count: report.count })}</p>
          </>
        }
        change={
          <>
            <ChangeLine change={change} basis={basis} />
            {report.asOf === todayKey() && <p className="text-sm text-muted-foreground">{t('report.asOfToday')}</p>}
          </>
        }
        refresh={refresh}
      />

      {/* 최근 7일은 기간 경계와 상관없이 늘 7칸이라 이 기간 매출이 0원이어도 보여 준다(앞 기간 추이). */}
      <RecentChart key={`recent-${chartKey}`} report={report} format={format} offset={offset} />

      {/* 취소가 더 많아 합계가 0 이하여도 거래가 있으면 차트를 보인다. */}
      {report.count > 0 || report.total !== 0 ? (
        <>
          <MethodChart key={`method-${chartKey}`} report={report} />
          <HourChart
            key={`hour-${chartKey}`}
            className={cn(!showWeekday && 'col-span-full')}
            report={report}
            format={format}
          />
          {showWeekday && <WeekdayChart key={`weekday-${chartKey}`} report={report} format={format} />}
          <CompareChart
            className="col-span-full"
            key={`compare-${chartKey}`}
            report={report}
            format={format}
            periodName={name}
            offset={offset}
            basis={basis}
            change={change}
          />
        </>
      ) : (
        <Card padding="none" className="col-span-full">
          <EmptyState icon={dataBarVerticalAscendingIcon} title={t('report.empty')} />
        </Card>
      )}
    </CardGrid>
  )
}

type ChartProps = { report: SalesReport; format: ChartFormat }

/**
 * 최근 7일 날짜별 매출(앱 홈 "리포트"로 들어왔을 때 가장 먼저 찾는 추이). `asOf`에서 거꾸로 7일이라
 * 이번 기간이면 오늘까지, 지난 기간이면 그 기간 마지막 날까지다. 가장 많은 날 막대만 진하게.
 */
function RecentChart({ report, format, offset }: ChartProps & { offset: number }) {
  const t = useT()
  const locale = useLocale()
  const peakDay = peakIndex(report.recent.map((day) => day.amount))
  const peak = peakDay ?? 0
  const label = (date: string) =>
    t('report.recent.dayLabel', { date: formatMonthDay(date, locale), weekday: formatWeekday(date, locale) })
  const peakDate = report.recent[peak]?.date ?? report.asOf

  return (
    <ChartCard
      // 넓은 창에서 옆 결제 유형 카드와 높이를 맞춘다.
      className="self-stretch"
      title={
        offset === 0
          ? t('report.recent.title')
          : t('report.recent.titleUntil', { date: formatMonthDay(report.asOf, locale) })
      }
      takeaway={peakDay === null ? t('report.empty') : t('report.recent.peak', { date: label(peakDate) })}
      table={{
        columns: [t('report.recent.column'), t('report.salesColumn')],
        rows: report.recent.map((day) => ({ key: day.date, cells: [label(day.date), format.value(day.amount)] })),
      }}
    >
      <BarChart
        data={report.recent.map((day) => ({
          key: day.date,
          tick: formatWeekday(day.date, locale, 'narrow'),
          label: label(day.date),
          value: day.amount,
        }))}
        highlightIndex={peak}
        format={format}
      />
    </ChartCard>
  )
}

/**
 * 결제 유형 구성(전체에서 차지하는 몫). 색·순서는 `PAY_TYPES` 순서로 고정이고 비율·금액은 옆 줄에 늘 보인다.
 * 취소가 더 많아 0 이하인 유형은 몫이 없다(줄에 금액만).
 */
function MethodChart({ report }: { report: SalesReport }) {
  const t = useT()
  const order = (payType: PayType | undefined) => (payType ? PAY_TYPES.indexOf(payType) : PAY_TYPES.length)
  const data = report.byMethod
    .toSorted((a, b) => order(a.payType) - order(b.payType))
    .map(({ payType, amount }) => ({
      key: payType ?? 'unknown',
      label: t(payType ? PAY_TYPE_LABEL[payType] : 'report.method.other'),
      value: amount,
      tone: SHARE_TONES[order(payType)] ?? ('other' as const),
    }))
  const peakItem = data[peakIndex(data.map((item) => item.value)) ?? -1]
  if (!peakItem) return null
  const percent = <Percent value={peakItem.value / data.reduce((sum, item) => sum + Math.max(0, item.value), 0)} />

  return (
    <ChartCard
      className="self-stretch"
      title={t('report.method.title')}
      takeaway={<Message k="report.method.peak" vars={{ method: peakItem.label, percent }} />}
    >
      <ShareChart
        shape="donut"
        center={
          <>
            <span className="text-2xl font-bold tabular-nums">{percent}</span>
            <span className="text-xs text-muted-foreground">{peakItem.label}</span>
          </>
        }
        data={data}
        renderValue={(value) => <Amount value={value} />}
      />
    </ChartCard>
  )
}

function HourChart({ className, report, format }: ChartProps & { className?: string }) {
  const t = useT()
  const peak = peakIndex(report.byHour) ?? 0
  const hourLabel = (hour: number) => t('report.hour.label', { hour })

  return (
    <ChartCard
      className={className}
      title={t('report.hour.title')}
      takeaway={t('report.hour.peak', { hour: hourLabel(peak) })}
      table={{
        columns: [t('report.hour.column'), t('report.salesColumn')],
        rows: HOURS.map((hour) => ({
          key: String(hour),
          cells: [hourLabel(hour), format.value(report.byHour[hour] ?? 0)],
        })),
      }}
    >
      <BarChart
        data={HOURS.map((hour) => ({
          key: String(hour),
          tick: String(hour),
          label: hourLabel(hour),
          value: report.byHour[hour] ?? 0,
        }))}
        highlightIndex={peak}
        format={format}
        // 6시간마다는 늘, 칸이 넉넉하면 3시간마다(큰 글씨·좁은 폰에서는 0·6·12·18만).
        tickStep={{ every: 6, roomyEvery: 3 }}
      />
    </ChartCard>
  )
}

function WeekdayChart({ report, format }: ChartProps) {
  const t = useT()
  const locale = useLocale()
  const averages = report.byWeekday.map((day) => day.average)
  const peak = peakIndex(averages) ?? 0
  const weekdayKey = (index: number) => addDays(REFERENCE_MONDAY, index)
  // 아직 오지 않은 요일(이번 주 진행 중)은 값이 아니라 "없음"이다: 0원 막대와 구분한다.
  const valueOf = (index: number) => ((report.byWeekday[index]?.days ?? 0) > 0 ? (averages[index] ?? 0) : null)

  return (
    <ChartCard
      title={t('report.weekday.title')}
      takeaway={t('report.weekday.peak', { weekday: formatWeekday(weekdayKey(peak), locale, 'long') })}
      table={{
        columns: [t('report.weekday.column'), t('report.weekday.average')],
        rows: WEEKDAYS.map((index) => ({
          key: String(index),
          cells: [formatWeekday(weekdayKey(index), locale, 'long'), format.value(valueOf(index))],
        })),
      }}
    >
      <BarChart
        data={WEEKDAYS.map((index) => ({
          key: String(index),
          tick: formatWeekday(weekdayKey(index), locale, 'narrow'),
          label: formatWeekday(weekdayKey(index), locale, 'long'),
          value: valueOf(index),
        }))}
        highlightIndex={peak}
        format={format}
      />
    </ChartCard>
  )
}

type CompareChartProps = ChartProps & {
  className?: string
  periodName: string
  offset: number
  basis: string
  change: SalesChange
}

/**
 * 이번 기간 vs 이전 기간 누적 매출(실선 vs 점선). 날짜가 아니라 "몇째 날"로 맞춰 겹친다(주는 요일, 달은 1일~31일).
 * 누적이라 진행 중인 기간도 "지금 이 시점에 앞서는지"가 바로 보인다(Shopify 비교 차트와 같은 방식).
 */
function CompareChart({ className, report, format, periodName: name, offset, basis, change }: CompareChartProps) {
  const t = useT()
  const locale = useLocale()
  const previousName = periodName(t, locale, report.unit, offset - 1, previousPeriod(report).from)
  const length = Math.max(daysOf(report.from, report.to).length, report.previousDaily.length)
  const slots = Array.from({ length }, (_, index) => index)

  const pad = (values: number[]) => slots.map((index) => values[index] ?? null)
  const current = pad(cumulative(report.daily.map((day) => day.amount)))
  const previous = pad(cumulative(report.previousDaily.map((day) => day.amount)))

  const isWeek = report.unit === 'week'
  const tick = (index: number) =>
    isWeek ? formatWeekday(addDays(REFERENCE_MONDAY, index), locale, 'narrow') : String(index + 1)
  const label = (index: number) =>
    isWeek
      ? formatWeekday(addDays(REFERENCE_MONDAY, index), locale, 'long')
      : t('report.compare.dayN', { n: index + 1 })

  const takeaway =
    change.type === 'up' || change.type === 'down' ? (
      <Message k={`report.compare.${change.type}`} vars={{ basis, amount: <Amount value={change.amount} /> }} />
    ) : change.type === 'same' ? (
      t('report.compare.same', { basis })
    ) : (
      t('report.change.noPrevious')
    )

  return (
    <ChartCard
      className={className}
      title={t(UNIT_TEXT[report.unit].compareTitle)}
      takeaway={takeaway}
      legend={
        <ChartLegend
          items={[
            { label: name, tone: 'primary', line: 'solid' },
            { label: previousName, tone: 'comparison', line: 'dashed' },
          ]}
        />
      }
      table={{
        columns: [
          t('report.compare.column'),
          t('report.compare.running', { period: name }),
          t('report.compare.running', { period: previousName }),
        ],
        rows: slots.map((index) => ({
          key: String(index),
          cells: [label(index), format.value(current[index] ?? null), format.value(previous[index] ?? null)],
        })),
      }}
    >
      <LineChart
        series={[
          { key: 'current', label: name, tone: 'primary', line: 'solid', values: current },
          { key: 'previous', label: previousName, tone: 'comparison', line: 'dashed', values: previous },
        ]}
        ticks={slots.map(tick)}
        labels={slots.map(label)}
        format={format}
        // 달은 1·8·15·22·29일만(31칸에 모두 쓰면 겹친다). 주는 요일 모두.
        tickStep={{ every: isWeek ? 1 : 7 }}
        defaultIndex={Math.max(0, report.daily.length - 1)}
      />
    </ChartCard>
  )
}
