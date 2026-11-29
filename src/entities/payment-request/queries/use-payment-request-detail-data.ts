import { useQuery } from '@tanstack/react-query'

import { fetchPaymentRequest, type PaymentRequestChannel } from '../api/payment-request-api'

import { PAYMENT_REQUEST_QUERY_KEYS } from './query-keys'

const STALE_TIME_MS = 30_000

export function usePaymentRequestDetailData(channel: PaymentRequestChannel, id: string) {
  return useQuery({
    queryKey: PAYMENT_REQUEST_QUERY_KEYS.detail(channel, id),
    queryFn: ({ signal }) => fetchPaymentRequest(channel, id, signal),
    staleTime: STALE_TIME_MS,
  })
}
