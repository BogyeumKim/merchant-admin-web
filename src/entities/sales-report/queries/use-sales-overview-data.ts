import { useQuery } from '@tanstack/react-query'

import { fetchSalesOverview } from '../api/sales-overview-api'

import { REFETCH_ON_APP_RESUME, SALES_REPORT_QUERY_KEYS } from './use-sales-report-data'

/** 탭을 오갈 때마다 다시 받지 않을 만큼만 둔다(목록과 같은 1분). */
const STALE_TIME_MS = 60_000

export function useSalesOverviewData() {
  return useQuery({
    queryKey: SALES_REPORT_QUERY_KEYS.overview,
    queryFn: ({ signal }) => fetchSalesOverview(signal),
    staleTime: STALE_TIME_MS,
    ...REFETCH_ON_APP_RESUME,
  })
}
