import { useQuery } from '@tanstack/react-query'

import { fetchTransactionMemo } from '../api/transaction-memo-api'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 메모는 이 화면에서만 바뀌고 저장하면 캐시를 바로 고친다. 다시 받을 일이 드물어 길게 둔다. */
const STALE_TIME_MS = 5 * 60_000

export function useTransactionMemoData(transactionId: string) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.memo(transactionId),
    queryFn: ({ signal }) => fetchTransactionMemo(transactionId, signal),
    staleTime: STALE_TIME_MS,
  })
}
