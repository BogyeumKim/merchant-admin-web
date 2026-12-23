import { z } from 'zod'

import { scopeParams, type ScopeFilter } from '@/entities/merchant'
import { apiJson, toQueryString } from '@/shared/api'

export const RANKING_PERIODS = ['today', 'month'] as const
export type RankingPeriod = (typeof RANKING_PERIODS)[number]

export type MerchantRankingParams = {
  /** 오늘 / 이번 달 1일부터 지금까지 */
  period: RankingPeriod
  /** 고른 범위. 없으면 계정 전체. */
  scope?: ScopeFilter
}

const merchantRankingSchema = z.object({
  /** 거래가 있는 가맹점만, 순매출(승인 − 취소)이 큰 순서. 취소가 더 많으면 음수다. */
  items: z.array(
    z.object({
      rank: z.number().int().positive(),
      merchantId: z.string(),
      merchantName: z.string().optional(),
      netSales: z.number().int(),
      approvedCount: z.number().int().nonnegative(),
      canceledCount: z.number().int().nonnegative(),
    }),
  ),
})
export type MerchantRanking = z.infer<typeof merchantRankingSchema>

/** 상위 10곳(서버 기본). 가맹점 한 곳 계정은 403이라 부르지 않는다. */
export function fetchMerchantRanking(
  { period, scope }: MerchantRankingParams,
  signal?: AbortSignal,
): Promise<MerchantRanking> {
  return apiJson(
    `/api/reports/merchant-ranking${toQueryString({ period, ...scopeParams(scope) })}`,
    merchantRankingSchema,
    { signal },
  )
}
