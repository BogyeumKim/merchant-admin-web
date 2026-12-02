import type { BiometricStatus } from '@/shared/bridge'
import { useBiometricStatus } from '@/shared/model/prefs-store'

/** 메뉴 행이 부제 줄에 보여 줄 수 있는 앱 상태의 출처(카탈로그 `appStatus`). 늘리면 아래 훅과 배지 표에 함께 더한다. */
export type AppStatusSource = 'biometric'

/** 앱이 `prefs`로 알려 준 표시 전용 값. 판단에 쓰지 않는다. */
export type AppStatus = { source: 'biometric'; value: BiometricStatus }

/** 출처의 지금 값. 출처가 없거나 앱이 아직(또는 이전 앱이라 끝내) 보내지 않았으면 `null`. */
export function useAppStatus(source: AppStatusSource | undefined): AppStatus | null {
  const biometric = useBiometricStatus()
  if (source === 'biometric' && biometric) return { source, value: biometric }
  return null
}
