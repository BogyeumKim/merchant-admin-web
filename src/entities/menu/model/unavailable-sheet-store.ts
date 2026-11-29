import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import type { MessageKey } from '@/shared/i18n'

/** 목록에서 누를 수 있는 막힌 상태(notApplicable은 목록에서 숨는다). */
type UnavailableReason = 'unavailable' | 'suspended'

type SheetContent = { titleKey: MessageKey; reason: UnavailableReason }

/** 닫을 때 내용은 남겨 둔다: 닫히는 애니메이션 동안 내용이 먼저 사라지지 않게. */
type State = { isOpen: boolean; content: SheetContent | null }

const initialState = { sheet: { isOpen: false, content: null } as State }

/** 미사용 메뉴 안내 시트. 호스트(`UnavailableSheetHost`)가 앱 루트에서 한 번만 그린다. */
const useUnavailableSheetStore = create(
  combine(initialState, (set) => ({
    actions: {
      open: (titleKey: MessageKey, reason: UnavailableReason) =>
        set({ sheet: { isOpen: true, content: { titleKey, reason } } }),
      close: () => set((state) => ({ sheet: { ...state.sheet, isOpen: false } })),
    },
  })),
)

export const useUnavailableSheet = () => useUnavailableSheetStore((store) => store.sheet)
export const useOpenUnavailableSheet = () => useUnavailableSheetStore((store) => store.actions.open)
export const useCloseUnavailableSheet = () => useUnavailableSheetStore((store) => store.actions.close)
