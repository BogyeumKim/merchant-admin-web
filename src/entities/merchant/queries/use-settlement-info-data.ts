import { useQuery } from '@tanstack/react-query'

import { fetchSettlementInfo } from '../api/settlement-info-api'

import { MERCHANT_QUERY_KEYS } from './query-keys'

/** 계좌·주기·수수료는 계약 변경 때만 바뀐다. 다시 들어올 때마다 받을 필요가 없다. */
const STALE_TIME_MS = 10 * 60_000

/** 가맹점 한 곳의 정산 계좌(가린 값)·정산 주기·결제수단별 수수료율. */
export function useSettlementInfoData(mid: string) {
  return useQuery({
    queryKey: MERCHANT_QUERY_KEYS.settlementInfo(mid),
    queryFn: ({ signal }) => fetchSettlementInfo(mid, signal),
    staleTime: STALE_TIME_MS,
  })
}
