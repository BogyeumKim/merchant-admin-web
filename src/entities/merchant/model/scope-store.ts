import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import type { ScopeSelection } from './scope'

/**
 * 고른 범위(메모리 전용). 브라우저 저장소·URL에 남기지 않는다(가맹점 이름이 들어 있다).
 * 탭(거래·정산·전체메뉴)은 WebView가 따로라 이 store는 한 탭 안에서만 공유된다.
 * TODO(브리지 담당 worker): 탭끼리 범위를 맞추려면 앱을 거친다.
 *   - 웹 → 앱: 범위를 바꾸면 알린다(`select` 안에서 postToApp, 메시지 이름·스키마는 `shared/bridge/messages.ts`에서 정한다).
 *   - 앱 → 웹: 다른 탭에서 바꾼 값을 받으면 `useSelectScope()`로 반영한다(이때는 다시 알리지 않는다).
 */
const initialState = { selected: null as ScopeSelection | null }

const useScopeStore = create(
  combine(initialState, (set) => ({
    actions: {
      select: (selected: ScopeSelection | null) => set({ selected }),
    },
  })),
)

export const useScopeSelection = () => useScopeStore((store) => store.selected)
export const useSelectScope = () => useScopeStore((store) => store.actions.select)
