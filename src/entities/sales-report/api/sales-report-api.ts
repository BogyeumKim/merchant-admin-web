import { z } from 'zod'

import { scopeParams, type ScopeFilter } from '@/entities/merchant'
import { PAY_TYPES } from '@/entities/transaction'
import { apiJson, toQueryString } from '@/shared/api'

import { REPORT_UNITS, type ReportUnit } from '../model/report-period'

/**
 * 매출 리포트 API(거래 데이터 집계). 금액은 승인 - 취소(원 단위 정수)라 취소가 많은 시간·날은 음수일 수 있다.
 * 날짜는 한국 날짜 키, 시간대는 한국 시각 기준.
 */

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const won = z.number().int()
const count = z.number().int().nonnegative()
const dailySchema = z.array(z.object({ date: dateKeySchema, amount: won }))

export type SalesReportParams = {
  unit: ReportUnit
  /** 기간 첫날(주는 월요일, 월은 1일). 끝은 서버가 단위로 정한다. */
  from: string
  /** 고른 범위. 없으면 계정 전체. */
  scope?: ScopeFilter
}

const salesReportSchema = z.object({
  unit: z.enum(REPORT_UNITS),
  from: dateKeySchema,
  to: dateKeySchema,
  /** 집계한 마지막 날. 진행 중인 기간이면 오늘(오늘은 지금 시각까지), 끝난 기간이면 `to`. */
  asOf: dateKeySchema,
  total: won,
  /** 승인 건수 */
  count,
  previous: z.object({
    from: dateKeySchema,
    to: dateKeySchema,
    /**
     * 비교 금액. 진행 중인 기간(마지막 날 포함)이면 이전 기간의 같은 날 같은 시각까지(그날이 없는 달이면 전체), 끝난 기간이면 이전 기간 전체.
     * 진행 중인 기간을 이전 기간 전체와 비교하면 늘 "줄었다"로 보이기 때문이다.
     */
    total: won,
    count,
  }),
  /** 0시~23시 매출 합(24칸). */
  byHour: z.array(won).length(24),
  /** 월요일~일요일(7칸) 하루 평균 매출. `days`는 그 요일이 기간에 몇 번 지났는지(0이면 아직 오지 않은 요일). */
  byWeekday: z.array(z.object({ average: won, days: count })).length(7),
  /** 이번 기간 날짜별 매출(`from` ~ `asOf`). */
  daily: dailySchema,
  /** 이전 기간 날짜별 매출(늘 하루 전체). 진행 중에는 더해도 `previous.total`이 아니므로 비교 금액으로 쓰지 않는다. */
  previousDaily: dailySchema,
  /**
   * `asOf`까지 7일(양 끝 포함) 날짜별 매출. 진행 중인 기간이면 오늘까지 최근 7일이라 앱 홈 "최근 7일"과 같은 숫자이고,
   * 기간 경계와 상관없이 7칸이다(월요일에 연 이번 주도 추이가 보이게).
   */
  recent: dailySchema.length(7),
  /** 결제 유형별 매출(거래가 있는 유형만). 합은 `total`. 알 수 없는 유형은 `payType` 없이 한 줄로 온다. */
  byMethod: z.array(z.object({ payType: z.enum(PAY_TYPES).optional().catch(undefined), amount: won })),
})
export type SalesReport = z.infer<typeof salesReportSchema>

/** `GET /api/reports/sales`: 한 기간 집계라 페이지를 나누지 않는다(최대 31일 + 이전 31일). */
export function fetchSalesReport({ unit, from, scope }: SalesReportParams, signal?: AbortSignal): Promise<SalesReport> {
  return apiJson(`/api/reports/sales${toQueryString({ unit, from, ...scopeParams(scope) })}`, salesReportSchema, {
    signal,
  })
}
