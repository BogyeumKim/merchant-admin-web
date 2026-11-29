import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import type { Locale } from '@/shared/bridge'

/** 앱이 보내는 표시 설정(`prefs`, `auth.token.locale`). 영속 저장하지 않는다: 앱이 매번 다시 보낸다. */
type Prefs = {
  locale: Locale
  hideAmounts: boolean
  /** 1 = 기본. 루트 글꼴 크기(rem 기준)에 곱한다. */
  fontScale: number
  /** `null`이면 시스템 설정(`prefers-color-scheme`)을 따른다. */
  colorScheme: 'light' | 'dark' | null
}

const initialState: Prefs = {
  locale: 'ko',
  hideAmounts: false,
  fontScale: 1,
  colorScheme: null,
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

/** React 밖(브리지, API 클라이언트)에서 쓰는 접근자. */
export const getLocale = (): Locale => usePrefsStore.getState().locale
export const updatePrefs = (next: Partial<Prefs>) => usePrefsStore.getState().actions.update(next)
export const subscribePrefs = (listener: (prefs: Prefs) => void) => usePrefsStore.subscribe(listener)
