import { dummyMerchantIdsInScope, getDummyMerchants } from '@/entities/merchant'
import { createSeededRandom } from '@/shared/api'
import { addDays, todayKey } from '@/shared/lib/date'
import { BUSINESS_TIME_ZONE } from '@/shared/lib/format'

import { daysOf, mondayIndex, previousPeriod, reportPeriod } from '../model/report-period'

import type { SalesReport, SalesReportParams } from './sales-report-api'

/**
 * 매출 리포트 더미 생성기. 서버 API가 생기면 이 파일을 지운다.
 * 날짜·시간 칸마다 날짜로 시드를 정한 난수를 써서(`createSeededRandom`) 같은 날은 언제 열어도 같은 값이다
 * (기간을 오가도 숫자가 바뀌지 않는다). 가맹점 구성은 다른 더미와 같은 앞 30곳(`?devScenario=`를 따른다).
 * 모양: 점심(12시)·저녁(18~19시)에 몰리는 음식점형, 금·토가 높은 요일 흐름.
 * 크기는 앱 홈 더미와 맞춘다(계정 전체 이번 주 약 420만 · 지난주 같은 기간 약 375만 · 한 달 약 3천만).
 * 계정 전체 매출을 정해 두고 가맹점마다 몫을 나누므로 시나리오(가맹점 수)가 달라도 계정 합계는 같은 크기다.
 */

const DAY_SEED = 20261203
const MERCHANT_SEED = 7_301
/** 다른 더미와 같은 상한(대리점 1,284곳을 모두 계산하지 않는다). */
const MAX_REPORT_MERCHANTS = 30
/** 계정 전체의 보통 하루 매출(원). 요일 크기 평균이 약 1.07이라 한 주 약 750만·한 달 약 3,200만. */
const BASE_DAILY = 1_000_000
/**
 * 이번 주(월요일~오늘) 배율. 앱 홈 더미의 "이번 주 420만 · 지난주 같은 기간 375만"(약 1.12배)처럼
 * 이번 주가 지난주보다 늘어난 흐름을 늘 보이게 한다(하루 흔들림만으로는 방향이 날마다 바뀐다).
 */
const THIS_WEEK_LIFT = 1.12
const AVERAGE_TICKET = 23_000

/** 월~일 상대 크기. */
const WEEKDAY_FACTOR = [0.86, 0.9, 0.95, 1, 1.28, 1.42, 1.08] as const
/** 0시~23시 상대 크기. */
const HOUR_SHAPE = [
  0.2, 0.1, 0.05, 0.03, 0.03, 0.08, 0.3, 0.8, 1.5, 2, 2.6, 4.2, 6, 4.4, 3, 2.6, 3, 4, 5.3, 5, 3.6, 2.2, 1.2, 0.6,
] as const
const HOUR_SHAPE_SUM = HOUR_SHAPE.reduce((sum, value) => sum + value, 0)

const round100 = (value: number) => Math.round(value / 100) * 100

const dayNumber = (dateKey: string) => Math.round(new Date(`${dateKey}T00:00:00Z`).getTime() / 86_400_000)

const hourFormat = new Intl.DateTimeFormat('en-US', { timeZone: BUSINESS_TIME_ZONE, hour: 'numeric', hourCycle: 'h23' })
/** 지금 한국 시각의 시(0~23). 오늘은 이 시 앞까지만 집계한다(진행 중인 하루). */
const currentHour = () => Number(hourFormat.format(new Date()))

/**
 * 범위 안 가맹점들이 계정 전체에서 차지하는 몫(0~1, 가맹점마다 규모 0.5~1.5배). 계정 전체(범위 없음)면 1,
 * 범위에 가맹점이 없으면 0.
 */
function scopeScale(params: SalesReportParams): number {
  const inScope = dummyMerchantIdsInScope(params.scope)
  let all = 0
  let selected = 0
  getDummyMerchants()
    .slice(0, MAX_REPORT_MERCHANTS)
    .forEach((merchant, index) => {
      const weight = 0.5 + createSeededRandom(MERCHANT_SEED + index).next()
      all += weight
      if (!inScope || inScope.has(merchant.id)) selected += weight
    })
  return all > 0 ? selected / all : 0
}

/** 날짜 키의 그 주 월요일. */
const mondayOf = (dateKey: string) => addDays(dateKey, -mondayIndex(dateKey))

/** 하루 24칸 매출. `hours`보다 뒤 칸은 0(오늘 아직 오지 않은 시간). */
function hourlySales(dateKey: string, scale: number, hours = 24): number[] {
  const random = createSeededRandom(DAY_SEED + dayNumber(dateKey))
  const lift = dateKey >= mondayOf(todayKey()) ? THIS_WEEK_LIFT : 1
  // 하루 흔들림은 ±5%: 배율 1.12와 합쳐도 이번 주가 늘 1.01~1.24배라 비교 방향이 날마다 뒤집히지 않는다.
  const dayFactor = (WEEKDAY_FACTOR[mondayIndex(dateKey)] ?? 1) * lift * (0.95 + 0.1 * random.next())
  return HOUR_SHAPE.map((shape, hour) => {
    const noise = 0.85 + 0.3 * random.next()
    return hour < hours ? round100(((BASE_DAILY * scale * dayFactor * shape) / HOUR_SHAPE_SUM) * noise) : 0
  })
}

const sum = (values: readonly number[]) => values.reduce((acc, value) => acc + value, 0)
const countOf = (amount: number) => Math.round(amount / AVERAGE_TICKET)

export function buildSalesReport(params: SalesReportParams): SalesReport {
  const today = todayKey()
  const scale = scopeScale(params)
  // 기간 경계는 화면과 같은 규칙으로 다시 자른다(`from`이 든 기간: 서버도 `from`과 단위만 믿는다).
  const period = reportPeriod(params.unit, 0, params.from)
  const asOf = period.to < today ? period.to : today
  const hoursOf = (day: string) => (day === today ? currentHour() : 24)

  const days = daysOf(period.from, asOf)
  const hourlyByDay = days.map((day) => hourlySales(day, scale, hoursOf(day)))
  const daily = days.map((date, index) => ({ date, amount: sum(hourlyByDay[index] ?? []) }))

  const byHour = HOUR_SHAPE.map((_, hour) => sum(hourlyByDay.map((hours) => hours[hour] ?? 0)))
  const byWeekday = WEEKDAY_FACTOR.map((_, weekday) => {
    const amounts = daily.filter((day) => mondayIndex(day.date) === weekday).map((day) => day.amount)
    return { average: amounts.length > 0 ? Math.round(sum(amounts) / amounts.length) : 0, days: amounts.length }
  })

  const previous = previousPeriod(period)
  const previousDaily = daysOf(previous.from, previous.to).map((date) => ({
    date,
    amount: sum(hourlySales(date, scale)),
  }))
  // 진행 중이면 같은 날수까지만(오늘은 이전 기간 그날도 지금 시각까지만) 비교한다.
  const inProgress = asOf < period.to
  const comparable = inProgress
    ? previousDaily
        .slice(0, days.length)
        .map((day, index) =>
          index === days.length - 1 ? sum(hourlySales(day.date, scale, hoursOf(asOf))) : day.amount,
        )
    : previousDaily.map((day) => day.amount)

  const total = sum(daily.map((day) => day.amount))
  const previousTotal = sum(comparable)
  return {
    unit: period.unit,
    from: period.from,
    to: period.to,
    asOf,
    total,
    count: countOf(total),
    previous: { from: previous.from, to: previous.to, total: previousTotal, count: countOf(previousTotal) },
    byHour,
    byWeekday,
    daily,
    previousDaily,
  }
}
