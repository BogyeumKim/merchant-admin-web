import { useMerchantFeatureAccessData } from '../queries/use-merchant-feature-access-data'

import { resolveFeatureStatus, type FeatureStatus, type MerchantFeature } from './feature-access'

export type FeatureGateState = {
  /** 아직 기능 상태를 받지 못했으면 `null`. */
  status: FeatureStatus | null
  /** 화면을 열어도 되는지. 상태 문자열 비교는 여기서만 한다(상태 모델이 바뀌면 이 파일만 고친다). */
  available: boolean
  isPending: boolean
  error: ReturnType<typeof useMerchantFeatureAccessData>['error']
  refetch: () => void
}

/**
 * 화면이 기능 사용 여부를 묻는 유일한 훅. 판단은 `resolveFeatureStatus` 한 곳에서 한다.
 * 화면 코드는 `status`를 직접 비교하지 말고 `available`과 안내 컴포넌트(`FeatureGate`, entities/menu)를 쓴다.
 */
export function useFeatureGate(feature: MerchantFeature): FeatureGateState {
  const { data, error, isPending, refetch } = useMerchantFeatureAccessData()
  const status = data ? resolveFeatureStatus(data, feature) : null
  return {
    status,
    available: status === 'available',
    isPending,
    error,
    refetch: () => void refetch(),
  }
}
