import { useQuery } from '@tanstack/react-query'

import { fetchFaqs } from '../api/faq-api'

import { SUPPORT_QUERY_KEYS } from './query-keys'

/** FAQ는 운영자가 가끔 고친다. */
const STALE_TIME_MS = 10 * 60_000

export function useFaqsData() {
  return useQuery({
    queryKey: SUPPORT_QUERY_KEYS.faqList,
    queryFn: ({ signal }) => fetchFaqs(signal),
    staleTime: STALE_TIME_MS,
  })
}
