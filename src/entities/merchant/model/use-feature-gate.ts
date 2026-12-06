import { useAccountScopeData } from '../queries/use-account-scope-data'

import type { FeatureKey, FeatureStatus } from './feature-status'

export type FeatureGateState = {
  /** 아직 기능 상태를 받지 못했으면 `null`. */
  status: FeatureStatus | null
  /** 화면을 열어도 되는지. 상태 문자열 비교는 여기서만 한다(상태 모델이 바뀌면 이 파일만 고친다). */
  available: boolean
  isPending: boolean
  error: ReturnType<typeof useAccountScopeData>['error']
  /** 마지막으로 받아 온 시각·다시 불러오는 중(`RefreshStatus` 줄). */
  updatedAt: number
  refreshing: boolean
  refetch: () => void
}

/**
 * 화면이 기능 사용 여부를 묻는 유일한 훅. 상태는 계정 범위 데이터(`fetchAccountScope`)의 계정 전체 기준 값이다.
 * 화면 코드는 `status`를 직접 비교하지 말고 `available`과 안내 컴포넌트(`FeatureGate`, entities/menu)를 쓴다.
 */
export function useFeatureGate(feature: FeatureKey): FeatureGateState {
  const { data, error, isPending, dataUpdatedAt, isFetching, refetch } = useAccountScopeData()
  const status = data ? data.features[feature] : null
  return {
    status,
    available: status === 'available',
    isPending,
    error,
    updatedAt: dataUpdatedAt,
    refreshing: isFetching,
    refetch: () => void refetch(),
  }
}
