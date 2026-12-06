import { z } from 'zod'

import type { ScopeFilter } from '@/entities/merchant'
import { dummyResponse } from '@/shared/api'

import { buildDepositTrend } from './deposit-trend-dummy'

/**
 * 월별 입금 추이(입금 리포트 차트). 서버 계약 전이라 몸통은 `dummyResponse` 한 줄이다.
 * 서버 초안: `GET /api/deposits/monthly?scope=&months=`(scope는 브리지 범위와 같은 `"<단계>:<ID>"`, 없으면 계정 전체).
 * 서버가 생기면 그 줄을 `apiJson(\`/api/deposits/monthly${toQueryString({ scope, months })}\`, schema, { signal })`로 바꾸고
 * `deposit-trend-dummy.ts`를 지운다.
 * - 담는 달은 끝난 달(지난달까지)만이다. 진행 중인 이번 달은 넣지 않는다(달 중간 합계를 지난 달들과 나란히 두면 줄어든 것처럼 보인다).
 * - `months`개 달을 오래된 달부터 담는다(입금이 없는 달도 0으로 담아 칸 수가 늘 같다).
 */

/** 고를 수 있는 기간(개월). 화면 상태이고 주소에 넣지 않는다. */
export const DEPOSIT_TREND_MONTHS = [6, 12] as const
export type DepositTrendMonths = (typeof DEPOSIT_TREND_MONTHS)[number]

export type DepositTrendParams = { months: DepositTrendMonths; scope?: ScopeFilter }

const won = z.number().int()

export const depositTrendSchema = z.object({
  months: z.array(
    z.object({
      month: z.string().regex(/^\d{4}-\d{2}$/),
      /** 그 달 입금일에 실제로 들어온 금액(원). 보류 중인 정산은 빠진다. */
      depositAmount: won,
      /** 그 달 입금 건수(가맹점별 정산 건) */
      depositCount: z.number().int().nonnegative(),
    }),
  ),
  summary: z.object({
    /** 담은 달 합계 */
    totalAmount: won,
    /** 담은 달 평균(원 단위 버림) */
    averageAmount: won,
    /** 마지막 달 − 그 전 달(원) */
    previousChangeAmount: won,
    /** 마지막 달 ÷ 그 전 달 − 1. 그 전 달이 0원이면 없다(나눌 수 없다). */
    previousChangeRate: z.number().optional(),
  }),
})
export type DepositTrend = z.infer<typeof depositTrendSchema>

export function fetchDepositTrend(params: DepositTrendParams, signal?: AbortSignal): Promise<DepositTrend> {
  return dummyResponse(depositTrendSchema, () => buildDepositTrend(params), { signal })
}
