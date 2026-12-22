import { useAccountScopeData } from '../queries/use-account-scope-data'

import type { AccessStatus, FeatureKey } from './feature-status'
import { accessStatus, type AccountPermission } from './scope'

export type FeatureGateState = {
  /** 아직 기능 상태를 받지 못했으면 `null`. */
  status: AccessStatus | null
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
 * **표시 전용이다. 권한은 서버가 정한다.** `available: false`면 화면이 안내로 바뀔 뿐 접근 통제가 아니다:
 * 같은 기능 API를 직접 불러도 서버가 토큰·가맹점 기준으로 거절(403)해야 한다. 계정 종류(토큰 userType)로 나누지 않는다.
 * 메뉴 목록 배지(`resolveSections`)와 직접 연 화면 안내(`FeatureGate`)가 모두 이 상태(같은 `fetchAccountScope` 값)를 본다.
 *
 * 화면이 기능 사용 여부를 묻는 유일한 훅. 상태는 계정 범위 데이터(`fetchAccountScope`)의 계정 전체 기준 값이다.
 * 화면 코드는 `status`를 직접 비교하지 말고 `available`과 안내 컴포넌트(`FeatureGate`, entities/menu)를 쓴다.
 * `permission`은 계정 권한까지 봐야 하는 화면·버튼(결제 요청·선지급)에서 넘긴다.
 */
export function useFeatureGate(feature?: FeatureKey, permission?: AccountPermission): FeatureGateState {
  const { data, error, isPending, dataUpdatedAt, isFetching, refetch } = useAccountScopeData()
  const status = data ? accessStatus(data, feature, permission) : null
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
