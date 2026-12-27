import { useQuery } from '@tanstack/react-query'

import { fetchCustomerCenter } from '../api/customer-center-api'

import { SUPPORT_QUERY_KEYS } from './query-keys'

/** 연락처는 거의 바뀌지 않는다. */
const STALE_TIME_MS = 10 * 60_000

export function useCustomerCenterData() {
  return useQuery({
    queryKey: SUPPORT_QUERY_KEYS.customerCenter,
    queryFn: ({ signal }) => fetchCustomerCenter(signal),
    staleTime: STALE_TIME_MS,
  })
}
