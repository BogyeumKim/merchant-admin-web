import { z } from 'zod'

import { scopeParams, type ScopeFilter } from '@/entities/merchant'
import { apiJson, toQueryString } from '@/shared/api'

import { won } from './settlement-api'

/**
 * 월별 입금 추이(서버 `GET /api/deposits/monthly`, 입금 리포트 차트).
 * 끝난 달(지난달까지)만 `months`개를 오래된 달부터 준다. 입금이 없는 달도 0으로 담아 칸 수가 늘 같다.
 */

/** 고를 수 있는 기간(개월). 화면 상태이고 주소에 넣지 않는다. */
export const DEPOSIT_TREND_MONTHS = [6, 12] as const
export type DepositTrendMonths = (typeof DEPOSIT_TREND_MONTHS)[number]

export type DepositTrendParams = { months: DepositTrendMonths; scope?: ScopeFilter }

const depositTrendSchema = z
  .object({
    months: z.array(
      z.object({
        month: z.string().regex(/^\d{4}-\d{2}$/),
        depositAmount: won,
        /** 그 달 정산 건수(가맹점별) */
        depositCount: z.number().int().nonnegative(),
      }),
    ),
  })
  .transform(({ months }) => {
    const totalAmount = months.reduce((sum, entry) => sum + entry.depositAmount, 0)
    const last = months.at(-1)?.depositAmount ?? 0
    const previous = months.at(-2)?.depositAmount ?? 0
    return {
      months,
      summary: {
        totalAmount,
        /** 담은 달 평균(원 단위 버림) */
        averageAmount: Math.trunc(totalAmount / Math.max(1, months.length)),
        /** 마지막 달 − 그 전 달(원) */
        previousChangeAmount: last - previous,
        /** 마지막 달 ÷ 그 전 달 − 1. 그 전 달이 0원 이하면 비율이 뜻이 없어 없다. */
        previousChangeRate: previous > 0 ? last / previous - 1 : undefined,
      },
    }
  })
export type DepositTrend = z.infer<typeof depositTrendSchema>

export function fetchDepositTrend({ months, scope }: DepositTrendParams, signal?: AbortSignal): Promise<DepositTrend> {
  return apiJson(`/api/deposits/monthly${toQueryString({ months, ...scopeParams(scope) })}`, depositTrendSchema, {
    signal,
  })
}
