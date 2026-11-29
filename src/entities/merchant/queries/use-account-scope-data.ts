import { useQuery } from '@tanstack/react-query'

import { fetchAccountScope } from '../api/account-scope-api'

import { MERCHANT_QUERY_KEYS } from './query-keys'

/** 범위·기능 상태는 로그인 세션 동안 거의 바뀌지 않는다. */
const STALE_TIME_MS = 10 * 60_000

/** 계정 범위 데이터(단계·가맹점 수·결제 유형·계정 전체 기준 기능 상태). */
export function useAccountScopeData() {
  return useQuery({
    queryKey: MERCHANT_QUERY_KEYS.accountScope,
    queryFn: ({ signal }) => fetchAccountScope(signal),
    staleTime: STALE_TIME_MS,
  })
}
