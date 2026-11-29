import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { fetchScopeNodes, type ScopeNodeParams } from '../api/scope-node-api'

import { MERCHANT_QUERY_KEYS } from './query-keys'

/** 범위 구성은 로그인 세션 동안 거의 바뀌지 않는다. */
const STALE_TIME_MS = 10 * 60_000

/** 필터 시트 가맹점 단계의 한 단계 목록. 탭을 옮기는 동안 이전 목록을 흐리게 남긴다. */
export function useScopeNodesData(params: ScopeNodeParams) {
  return useQuery({
    queryKey: [...MERCHANT_QUERY_KEYS.scopeNodes, params],
    queryFn: ({ signal }) => fetchScopeNodes(params, signal),
    placeholderData: keepPreviousData,
    staleTime: STALE_TIME_MS,
  })
}
