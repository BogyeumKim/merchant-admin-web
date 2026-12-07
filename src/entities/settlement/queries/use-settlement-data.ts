import { keepPreviousData, skipToken, useInfiniteQuery, useQuery } from '@tanstack/react-query'

import type { ScopeFilter } from '@/entities/merchant'

import {
  fetchDepositReport,
  fetchSettlementCalendar,
  fetchSettlementDetail,
  fetchSettlementHolds,
  fetchSettlements,
  fetchVatReport,
  type DepositReportParams,
  type SettlementCalendarParams,
  type SettlementFilters,
  type VatReportParams,
} from '../api/settlement-api'
import { fetchDepositTrend, type DepositTrendParams } from '../api/deposit-trend-api'

import { SETTLEMENT_QUERY_KEYS } from './query-keys'

/** 정산 금액은 하루 두 번(1차·2차 확정) 정도 바뀐다. 화면을 오가는 동안 다시 받지 않을 만큼만 둔다. */
const STALE_TIME_MS = 60_000
/** 지난 신고 기간 자료는 거의 바뀌지 않는다. */
const VAT_STALE_TIME_MS = 10 * 60_000

/**
 * 보류 배너. 범위는 목록과 같이 쿼리 키 객체에 둔다(범위가 바뀌면 다시 받는다).
 * 범위를 바꾸는 동안 이전 값을 두어(달력과 같음) 배너가 사라졌다 다시 나타나며 아래 배치를 흔들지 않게 한다.
 */
export function useSettlementHoldsData(scope: ScopeFilter | undefined) {
  return useQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.holds, { scope }],
    queryFn: ({ signal }) => fetchSettlementHolds(scope, signal),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}

export function useSettlementsData(filters: SettlementFilters) {
  return useInfiniteQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.list, filters],
    queryFn: ({ pageParam, signal }) => fetchSettlements(filters, { cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    // 필터를 바꾸는 동안 이전 목록을 흐리게 남겨 둔다(화면이 비었다 채워지며 튀지 않게).
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}

export function useSettlementDetailData(id: string) {
  return useQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.detail, id],
    queryFn: ({ signal }) => fetchSettlementDetail(id, { signal }),
    staleTime: STALE_TIME_MS,
  })
}

export function useDepositReportData(params: DepositReportParams) {
  return useQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.depositReport, params],
    queryFn: ({ signal }) => fetchDepositReport(params, signal),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}

/** 월별 입금 추이(끝난 달만이라 하루 안에는 바뀌지 않는다). 기간·범위를 바꾸는 동안 이전 차트를 흐리게 남겨 둔다. */
export function useDepositTrendData(params: DepositTrendParams) {
  return useQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.depositTrend, params],
    queryFn: ({ signal }) => fetchDepositTrend(params, signal),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}

export function useVatReportData(params: VatReportParams) {
  return useQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.vatReport, params],
    queryFn: ({ signal }) => fetchVatReport(params, signal),
    placeholderData: keepPreviousData,
    staleTime: VAT_STALE_TIME_MS,
  })
}

/**
 * 정산 달력. 달을 넘기는 동안 이전 달을 흐리게 남겨 둔다(칸이 비었다 채워지며 튀지 않게).
 * `null`이면 부르지 않는다(정산 내역을 직접 설정 기간으로 볼 때는 달력이 없다).
 */
export function useSettlementCalendarData(params: SettlementCalendarParams | null) {
  return useQuery({
    queryKey: [...SETTLEMENT_QUERY_KEYS.calendar, params],
    queryFn: params ? ({ signal }) => fetchSettlementCalendar(params, signal) : skipToken,
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
