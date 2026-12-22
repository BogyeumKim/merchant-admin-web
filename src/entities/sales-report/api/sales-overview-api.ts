import { z } from 'zod'

import { apiJson, dummyResponse } from '@/shared/api'
import { isInApp } from '@/shared/bridge'

import { buildSalesOverview } from './sales-overview-dummy'

const won = z.number().int()
const count = z.number().int().nonnegative()

/**
 * 계정 전체 매출 요약(서버 `GET /api/home/summary`, 앱 홈과 같은 응답)에서 거래 탭 대표 카드가 쓰는 값만.
 * 매출은 승인 − 취소, 한국 시각 기준.
 */
const salesOverviewSchema = z.object({
  /** 이번 달 1일 ~ 지금 */
  monthSales: won,
  /** 지난달 1일 ~ 같은 날 같은 시각 */
  lastMonthSalesToDate: won,
  /** 오늘 승인·취소 건수 */
  approvalCount: count,
  cancellationCount: count,
  /** 최근 7일(오래된 순, 마지막이 오늘) */
  weeklySales: z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), amount: won })).min(1),
})
export type SalesOverview = z.infer<typeof salesOverviewSchema>

export function fetchSalesOverview(signal?: AbortSignal): Promise<SalesOverview> {
  // 앱 밖 개발 브라우저의 가짜 토큰은 서버가 401로 끊어 모든 탭이 빈 화면이 된다(`fetchAccountScope`와 같은 이유, 운영 빌드에서는 빠진다).
  if (import.meta.env.DEV && !isInApp()) return dummyResponse(salesOverviewSchema, buildSalesOverview, { signal })
  return apiJson('/api/home/summary', salesOverviewSchema, { signal })
}
