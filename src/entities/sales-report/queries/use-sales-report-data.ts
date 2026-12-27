import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { fetchSalesReport, type SalesReportParams } from '../api/sales-report-api'

/** 리포트 쿼리 키. 새 차트 메뉴(다른 리포트)는 같은 `all` 아래에 자기 키를 더한다. */
export const SALES_REPORT_QUERY_KEYS = {
  all: ['report'] as const,
  sales: ['report', 'sales'] as const,
  overview: ['report', 'overview'] as const,
  ranking: ['report', 'ranking'] as const,
}

/** 집계는 거래가 쌓이면 바뀐다. 기간·범위를 오가는 동안 다시 받지 않을 만큼만 둔다(목록과 같은 1분). */
const STALE_TIME_MS = 60_000

/**
 * 앱이 다시 앞에 오면(WebView visibilitychange) `staleTime`이 지난 값만 새로 받는다(앱 기본값은 꺼짐, 리포트 쿼리만 켠다).
 * 화면이 떠 있는 채 날이 바뀌면 어제 값이 "이번 달"·"오늘"로 남기 때문이다. 새로 받을 때 화면도 다시 그려져 기간이 새 날짜로 바뀐다.
 */
export const REFETCH_ON_APP_RESUME = { refetchOnWindowFocus: true } as const

/** 범위는 목록 필터처럼 키 객체에 둔다(범위를 바꾸면 다시 받는다). */
export function useSalesReportData(params: SalesReportParams) {
  return useQuery({
    queryKey: [...SALES_REPORT_QUERY_KEYS.sales, params],
    queryFn: ({ signal }) => fetchSalesReport(params, signal),
    // 기간을 넘기는 동안 이전 차트를 흐리게 남겨 둔다(차트가 사라졌다 나타나며 튀지 않게).
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
    ...REFETCH_ON_APP_RESUME,
  })
}
