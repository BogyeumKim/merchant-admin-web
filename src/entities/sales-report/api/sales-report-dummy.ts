import {
  dummyAccountDailySales,
  dummyMerchantIdsInScope,
  getDummyMerchants,
  splitDummyAmount,
} from '@/entities/merchant'
import { createSeededRandom } from '@/shared/api'
import { addDays, todayKey } from '@/shared/lib/date'

import { daysOf, mondayIndex, previousPeriod, reportPeriod } from '../model/report-period'

import { SALES_METHODS, type SalesReport, type SalesReportParams } from './sales-report-api'

/**
 * 매출 리포트 더미 생성기. 서버 API가 생기면 이 파일을 지운다.
 * 날짜별 금액은 계정 공용 더미(`dummyAccountDailySales`, 앱 홈 더미와 같은 숫자)에서 가져오고, 여기서는 모양만 만든다:
 * 날짜로 시드를 정한 난수(`createSeededRandom`)로 점심(12시)·저녁(18~19시)에 몰리는 24칸을 만들고 그날 금액에 맞춰 나눈다
 * (시간대 합 = 그날 매출, 요일 평균 = 그 요일 날들의 평균). 같은 날은 언제 열어도 같은 값이다.
 * 오늘은 앱 홈과 같이 하루 금액 전체(지금까지 집계분)로 두고 이전 기간과도 하루 전체끼리 같은 날수로 비교한다:
 * 요약·비교 문장·누적 차트·표가 모두 `daily`/`previousDaily` 한 벌에서 나온다.
 * 가맹점 구성은 다른 더미와 같은 앞 30곳(`?devScenario=`를 따른다). 계정 전체 매출을 가맹점마다 몫으로 나누므로
 * 시나리오(가맹점 수)가 달라도 계정 합계는 같다.
 */

/** 날짜마다 시간대 모양을 정하는 시드. */
const DAY_SEED = 20261203
const MERCHANT_SEED = 7_301
/** 다른 더미와 같은 상한(대리점 1,284곳을 모두 계산하지 않는다). */
const MAX_REPORT_MERCHANTS = 30
const AVERAGE_TICKET = 33_000

/** 0시~23시 상대 크기. */
const HOUR_SHAPE = [
  0.2, 0.1, 0.05, 0.03, 0.03, 0.08, 0.3, 0.8, 1.5, 2, 2.6, 4.2, 6, 4.4, 3, 2.6, 3, 4, 5.3, 5, 3.6, 2.2, 1.2, 0.6,
] as const

/** 결제수단 비중(`SALES_METHODS` 순서: 신용카드·체크카드·간편결제·수기결제). 기간마다 조금씩 흔든다. */
const METHOD_SHARE = [0.54, 0.26, 0.16, 0.04] as const
const METHOD_SEED = 4_217

const dayNumber = (dateKey: string) => Math.round(new Date(`${dateKey}T00:00:00Z`).getTime() / 86_400_000)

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

/** 그날(범위 몫) 매출을 24칸으로 나눈다. 합은 정확히 그날 매출이다. */
function hourlySales(dateKey: string, scale: number, today: string): number[] {
  const amount = Math.round((dummyAccountDailySales(dateKey, today) * scale) / 100) * 100
  const random = createSeededRandom(DAY_SEED + dayNumber(dateKey))
  return splitDummyAmount(
    amount,
    HOUR_SHAPE.map((shape) => shape * (0.85 + 0.3 * random.next())),
  )
}

const sum = (values: readonly number[]) => values.reduce((acc, value) => acc + value, 0)
const countOf = (amount: number) => Math.round(amount / AVERAGE_TICKET)

export function buildSalesReport(params: SalesReportParams): SalesReport {
  const today = todayKey()
  const scale = scopeScale(params)
  // 기간 경계는 화면과 같은 규칙으로 다시 자른다(`from`이 든 기간: 서버도 `from`과 단위만 믿는다).
  const period = reportPeriod(params.unit, 0, params.from)
  const asOf = period.to < today ? period.to : today

  const days = daysOf(period.from, asOf)
  const hourlyByDay = days.map((day) => hourlySales(day, scale, today))
  const daily = days.map((date, index) => ({ date, amount: sum(hourlyByDay[index] ?? []) }))

  const byHour = HOUR_SHAPE.map((_, hour) => sum(hourlyByDay.map((hours) => hours[hour] ?? 0)))
  const byWeekday = [0, 1, 2, 3, 4, 5, 6].map((weekday) => {
    const amounts = daily.filter((day) => mondayIndex(day.date) === weekday).map((day) => day.amount)
    return { average: amounts.length > 0 ? Math.round(sum(amounts) / amounts.length) : 0, days: amounts.length }
  })

  const previous = previousPeriod(period)
  const previousDaily = daysOf(previous.from, previous.to).map((date) => ({
    date,
    amount: sum(hourlySales(date, scale, today)),
  }))
  // 진행 중이면 이전 기간도 같은 날수까지만 비교한다(이번 주 5일째면 지난주 월~금). 누적 차트의 같은 칸 값과 같다.
  const comparable = previousDaily.slice(0, asOf < period.to ? days.length : previousDaily.length)

  // 최근 7일은 기간 경계와 상관없이 `asOf`에서 거꾸로 7일(앱 홈 "최근 7일"과 같은 숫자).
  const recent = [6, 5, 4, 3, 2, 1, 0].map((back) => {
    const date = addDays(asOf, -back)
    return { date, amount: sum(hourlySales(date, scale, today)) }
  })

  const total = sum(daily.map((day) => day.amount))
  const methodRandom = createSeededRandom(METHOD_SEED + dayNumber(period.from))
  const methodAmounts = splitDummyAmount(
    total,
    METHOD_SHARE.map((share) => share * (0.85 + 0.3 * methodRandom.next())),
  )
  const byMethod = SALES_METHODS.map((method, index) => ({ method, amount: methodAmounts[index] ?? 0 }))
  const previousTotal = sum(comparable.map((day) => day.amount))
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
    recent,
    byMethod,
  }
}
