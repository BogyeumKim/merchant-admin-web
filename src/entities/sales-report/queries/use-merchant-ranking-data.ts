import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { fetchMerchantRanking, type MerchantRankingParams } from '../api/merchant-ranking-api'

import { REFETCH_ON_APP_RESUME, SALES_REPORT_QUERY_KEYS } from './use-sales-report-data'

/** 매출 리포트와 같은 1분. */
const STALE_TIME_MS = 60_000

export function useMerchantRankingData(params: MerchantRankingParams) {
  return useQuery({
    queryKey: [...SALES_REPORT_QUERY_KEYS.ranking, params],
    queryFn: ({ signal }) => fetchMerchantRanking(params, signal),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
    ...REFETCH_ON_APP_RESUME,
  })
}
