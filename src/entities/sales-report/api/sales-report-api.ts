import { z } from 'zod'

import type { ScopeFilter } from '@/entities/merchant'
import { dummyResponse } from '@/shared/api'

import { REPORT_UNITS, type ReportUnit } from '../model/report-period'

import { buildSalesReport } from './sales-report-dummy'

/**
 * 매출 리포트 API(거래 데이터 집계). 서버 계약 전이라 몸통은 `dummyResponse` 한 줄이다.
 * 서버가 생기면 그 줄을 `apiJson(\`/api/reports/sales${toQueryString({ unit, from, scopeLevel: scope?.level,
 * scopeId: scope?.id })}\`, salesReportSchema, { signal })`로 바꾸고 `sales-report-dummy.ts`를 지운다.
 * 금액은 승인 - 취소(원 단위 정수), 날짜는 한국 날짜 키, 시간대는 한국 시각 기준.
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

export const salesReportSchema = z.object({
  unit: z.enum(REPORT_UNITS),
  from: dateKeySchema,
  to: dateKeySchema,
  /** 집계한 마지막 날. 진행 중인 기간이면 오늘(오늘은 지금 시각까지), 끝난 기간이면 `to`. */
  asOf: dateKeySchema,
  total: won,
  count,
  previous: z.object({
    from: dateKeySchema,
    to: dateKeySchema,
    /**
     * 비교 금액. 진행 중인 기간이면 이전 기간의 같은 날수까지(이번 주 3일째면 지난주 월~수), 끝난 기간이면 이전 기간 전체.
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
  /** 이전 기간 날짜별 매출(전체). */
  previousDaily: dailySchema,
})
export type SalesReport = z.infer<typeof salesReportSchema>

/** 한 기간 집계라 페이지를 나누지 않는다(최대 31일 + 이전 31일). */
export function fetchSalesReport(params: SalesReportParams, signal?: AbortSignal): Promise<SalesReport> {
  return dummyResponse(salesReportSchema, () => buildSalesReport(params), { signal })
}
