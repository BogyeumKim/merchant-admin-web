import { useQuery } from '@tanstack/react-query'

import { fetchTerms } from '../api/terms-api'

import { SUPPORT_QUERY_KEYS } from './query-keys'

/** 약관은 개정 때만 바뀐다. */
const STALE_TIME_MS = 30 * 60_000

export function useTermsDetailData(id: string) {
  return useQuery({
    queryKey: SUPPORT_QUERY_KEYS.termsDetail(id),
    queryFn: ({ signal }) => fetchTerms(id, signal),
    staleTime: STALE_TIME_MS,
  })
}
