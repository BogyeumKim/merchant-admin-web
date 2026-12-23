import { useQuery } from '@tanstack/react-query'

import { fetchInterestFreeEvents } from '../api/interest-free-api'

import { SUPPORT_QUERY_KEYS } from './query-keys'

/** 행사는 대개 달마다 바뀐다. */
const STALE_TIME_MS = 10 * 60_000

export function useInterestFreeEventsData() {
  return useQuery({
    queryKey: SUPPORT_QUERY_KEYS.interestFreeEvents,
    queryFn: ({ signal }) => fetchInterestFreeEvents(signal),
    staleTime: STALE_TIME_MS,
  })
}
