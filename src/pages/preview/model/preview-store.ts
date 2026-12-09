import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import { EMPTY_PATH, type ScopePath } from '../scope'

/**
 * 시안 안에서만 쓰는 상태(앱 prefs·URL·저장소에 남기지 않는다). 화면 전환마다 페이지가 다시 그려지므로 모듈 store에 둔다.
 * - 보기 설정: 라이트·다크, 글자 크기, 막힌 행 오른쪽 신호(화살표 / 없음) 비교 토글
 * - 시나리오별로 고른 범위 경로
 */
type PreviewState = {
  theme: 'light' | 'dark'
  text: '100' | '175'
  blockedHint: 'chevron' | 'none'
  paths: Record<string, ScopePath>
}

const initialState: PreviewState = { theme: 'light', text: '100', blockedHint: 'chevron', paths: {} }

const usePreviewStore = create(
  combine(initialState, (set) => ({
    actions: {
      setTheme: (theme: PreviewState['theme']) => set({ theme }),
      setText: (text: PreviewState['text']) => set({ text }),
      setBlockedHint: (blockedHint: PreviewState['blockedHint']) => set({ blockedHint }),
      setPath: (scenarioId: string, path: ScopePath) =>
        set((state) => ({ paths: { ...state.paths, [scenarioId]: path } })),
    },
  })),
)

export const usePreviewTheme = () => usePreviewStore((state) => state.theme)
export const usePreviewText = () => usePreviewStore((state) => state.text)
export const useBlockedHint = () => usePreviewStore((state) => state.blockedHint)
export const useScopePath = (scenarioId: string) => usePreviewStore((state) => state.paths[scenarioId] ?? EMPTY_PATH)
export const usePreviewActions = () => usePreviewStore((state) => state.actions)
