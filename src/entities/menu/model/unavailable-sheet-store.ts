import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import type { MessageKey } from '@/shared/i18n'

import type { BlockedReason } from './availability'

type SheetContent = { titleKey: MessageKey; reason: BlockedReason }

/** 닫을 때 내용은 남겨 둔다: 닫히는 애니메이션 동안 내용이 먼저 사라지지 않게. */
type State = { isOpen: boolean; content: SheetContent | null }

const initialState = { sheet: { isOpen: false, content: null } as State }

/** 막힌 메뉴 이유 시트. 호스트(`UnavailableSheetHost`)가 앱 루트에서 한 번만 그린다(시트를 겹쳐 열지 않는다). */
const useUnavailableSheetStore = create(
  combine(initialState, (set) => ({
    actions: {
      open: (titleKey: MessageKey, reason: BlockedReason) =>
        set({ sheet: { isOpen: true, content: { titleKey, reason } } }),
      close: () => set((state) => ({ sheet: { ...state.sheet, isOpen: false } })),
    },
  })),
)

export const useUnavailableSheet = () => useUnavailableSheetStore((store) => store.sheet)
export const useOpenUnavailableSheet = () => useUnavailableSheetStore((store) => store.actions.open)
export const useCloseUnavailableSheet = () => useUnavailableSheetStore((store) => store.actions.close)
