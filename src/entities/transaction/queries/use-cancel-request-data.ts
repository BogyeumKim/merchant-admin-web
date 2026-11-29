import { useQuery } from '@tanstack/react-query'

import { fetchCancelRequest } from '../api/cancel-request-api'

import { TRANSACTION_QUERY_KEYS } from './query-keys'

/** 처리 상태가 바뀌었는지 보러 들어오는 화면이라 짧게 둔다. */
const STALE_TIME_MS = 15_000

export function useCancelRequestData(id: string) {
  return useQuery({
    queryKey: TRANSACTION_QUERY_KEYS.cancelRequestDetail(id),
    queryFn: ({ signal }) => fetchCancelRequest(id, signal),
    staleTime: STALE_TIME_MS,
  })
}
