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
    // 실패해도 메뉴는 배지 없이 그리고 행마다 이 쿼리를 읽는다(`useBlockedText`). 기본값(true)이면 실패 뒤 새로 붙은 행이
    // 곧바로 다시 불러 → 불러오는 동안 행이 빠졌다 → 실패하면 또 붙어 다시 부르는 고리가 생긴다.
    // 다시 부르기는 메뉴에서 연 화면의 "↻"(`FeatureGate`·범위 화면의 `RefreshStatus`)가 한다(탭 루트 메뉴 목록에는 실패 줄이 없다).
    retryOnMount: false,
  })
}
