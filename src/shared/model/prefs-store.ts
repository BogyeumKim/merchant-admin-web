import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import type { BiometricStatus, Locale } from '@/shared/bridge'

/**
 * 앱이 보내는 표시 설정(`prefs`, `auth.token.locale`, 첫 화면용 URL 쿼리 `theme`·`lang`).
 * 영속 저장하지 않는다: 앱이 매번 다시 보낸다.
 */
export type Prefs = {
  locale: Locale
  hideAmounts: boolean
  /** 1 = 기본. 루트 글꼴 크기(rem 기준)에 곱한다. */
  fontScale: number
  /** `null`이면 시스템 설정(`prefers-color-scheme`)을 따른다. */
  colorScheme: 'light' | 'dark' | null
  /**
   * 생체 인증 로그인 상태. 전체메뉴 행 표시 전용이라 어떤 판단에도 쓰지 않고 로그에 남기지 않는다.
   * `null` = 아직 모름(이전 앱은 보내지 않는다): 행에 상태를 그리지 않는다.
   */
  biometric: BiometricStatus | null
}

const initialState: Prefs = {
  locale: 'ko',
  hideAmounts: false,
  fontScale: 1,
  colorScheme: null,
  biometric: null,
}

const usePrefsStore = create(
  combine(initialState, (set) => ({
    actions: {
      update: (next: Partial<Prefs>) => set(next),
    },
  })),
)

export const useLocale = () => usePrefsStore((store) => store.locale)
export const useHideAmounts = () => usePrefsStore((store) => store.hideAmounts)
export const useBiometricStatus = () => usePrefsStore((store) => store.biometric)

/** React 밖(브리지, API 클라이언트)에서 쓰는 접근자. */
export const getLocale = (): Locale => usePrefsStore.getState().locale
export const getPrefs = (): Prefs => {
  const { locale, hideAmounts, fontScale, colorScheme, biometric } = usePrefsStore.getState()
  return { locale, hideAmounts, fontScale, colorScheme, biometric }
}
export const updatePrefs = (next: Partial<Prefs>) => usePrefsStore.getState().actions.update(next)
export const subscribePrefs = (listener: (prefs: Prefs) => void) => usePrefsStore.subscribe(listener)
