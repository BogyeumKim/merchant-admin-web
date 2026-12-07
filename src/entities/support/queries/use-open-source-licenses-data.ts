import { useQuery } from '@tanstack/react-query'

import { fetchOpenSourceLicenses } from '../api/open-source-licenses-api'

import { SUPPORT_QUERY_KEYS } from './query-keys'

/** 배포 때만 바뀐다: 한 번 받으면 화면을 다시 열어도 다시 받지 않는다. */
const STALE_TIME_MS = Infinity

export function useOpenSourceLicensesData() {
  return useQuery({
    queryKey: SUPPORT_QUERY_KEYS.openSourceLicenses,
    queryFn: ({ signal }) => fetchOpenSourceLicenses(signal),
    staleTime: STALE_TIME_MS,
  })
}
