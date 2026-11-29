import { useQuery } from '@tanstack/react-query'

import { fetchCashReceipt } from '../api/cash-receipt-api'

import { CASH_RECEIPT_QUERY_KEYS } from './query-keys'

/** 발행된 영수증은 취소 말고는 바뀌지 않는다. */
const STALE_TIME_MS = 5 * 60_000

export function useCashReceiptDetailData(id: string) {
  return useQuery({
    queryKey: CASH_RECEIPT_QUERY_KEYS.detail(id),
    queryFn: ({ signal }) => fetchCashReceipt(id, signal),
    staleTime: STALE_TIME_MS,
  })
}
