import { useQuery } from '@tanstack/react-query'

import { fetchTransaction } from '../api/transaction-api'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 한 건의 상태는 취소될 때만 바뀐다. 목록과 상세를 오가는 사이에는 다시 받지 않는다. 없는 거래(400)는 다시 보내지 않는다(전역 재시도 규칙). */
const STALE_TIME_MS = 60_000

export function useTransactionData(id: string) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.detail(id),
    queryFn: ({ signal }) => fetchTransaction(id, signal),
    staleTime: STALE_TIME_MS,
  })
}
