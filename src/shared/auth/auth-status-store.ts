import { create } from 'zustand'
import { combine } from 'zustand/middleware'

/**
 * 화면이 볼 인증 상태만 둔다. **토큰은 여기 두지 않는다**(`session.ts` 모듈 변수 전용).
 * - `waiting`: 앱의 `auth.token`을 기다리는 중(빈 화면)
 * - `ready`: 토큰 있음
 * - `ended`: 앱이 세션을 지웠거나(`auth.cleared`) 서버가 401을 줬다(빈 화면, 앱이 로그아웃을 처리)
 */
export type AuthStatus = 'waiting' | 'ready' | 'ended'

const useAuthStatusStore = create(
  combine({ status: 'waiting' }, (set) => ({
    actions: {
      setStatus: (status: AuthStatus) => set({ status }),
    },
  })),
)

export const useAuthStatus = () => useAuthStatusStore((store) => store.status)

/** React 밖(세션 모듈)에서 상태를 바꿀 때만 쓴다. */
export const setAuthStatus = (status: AuthStatus) => useAuthStatusStore.getState().actions.setStatus(status)
