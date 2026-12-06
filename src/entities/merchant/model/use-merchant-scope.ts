import { useAccountScopeData } from '../queries/use-account-scope-data'

import { toMerchantScope, type MerchantScope } from './scope'
import { useScopeSelection } from './scope-store'

/**
 * 화면이 범위를 묻는 훅: `{ levels, merchantCount, selectable, selected }`. 아직 받지 못했으면 `scope`가 `undefined`.
 * 계정 종류로 화면을 나누지 않는다. 고를 수 있는지는 `selectable`만 본다.
 */
export function useMerchantScope(): {
  scope: MerchantScope | undefined
  error: ReturnType<typeof useAccountScopeData>['error']
  /** 마지막으로 받아 온 시각·다시 불러오는 중(`RefreshStatus` 줄). */
  updatedAt: number
  refreshing: boolean
  refetch: () => void
} {
  const { data, error, dataUpdatedAt, isFetching, refetch } = useAccountScopeData()
  const selected = useScopeSelection()
  return {
    scope: data ? toMerchantScope(data, selected) : undefined,
    error,
    updatedAt: dataUpdatedAt,
    refreshing: isFetching,
    refetch: () => void refetch(),
  }
}
