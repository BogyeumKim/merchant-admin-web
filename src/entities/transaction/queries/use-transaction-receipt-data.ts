import { useQuery } from '@tanstack/react-query'

import { fetchTransactionReceipt } from '../api/transaction-receipt-api'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 영수증 값은 거래가 취소될 때만 바뀐다(거래 상세와 같은 기준). */
const STALE_TIME_MS = 60_000

export function useTransactionReceiptData(id: string) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.receipt(id),
    queryFn: ({ signal }) => fetchTransactionReceipt(id, signal),
    staleTime: STALE_TIME_MS,
  })
}
