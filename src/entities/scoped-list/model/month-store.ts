import { useState } from 'react'
import { NavigationType, useNavigationType } from 'react-router'
import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import { monthKeyOf, todayKey } from '@/shared/lib/date'

/** 이번 달 키(`YYYY-MM`, 한국 날짜). */
export const currentMonthKey = () => monthKeyOf(todayKey())

/**
 * 월별 목록(`ListKind.monthly`)이 보던 달. 메모리에만 둔다: 달은 주소·저장소에 넣지 않는다(정산 화면 규칙).
 * 다른 조건은 주소에 있어 상세에 갔다 와도 남지만, 좁은 창에서는 목록 화면이 다시 마운트되므로 보던 달을 여기 남겨 둔다.
 * 키는 목록 종류 제목(종류마다 따로 기억한다).
 */
const initialState: { months: Partial<Record<string, string>> } = { months: {} }

const useMonthStore = create(
  combine(initialState, (set) => ({
    actions: {
      remember: (key: string, month: string) => set((state) => ({ months: { ...state.months, [key]: month } })),
    },
  })),
)

/**
 * 보던 달. 앞으로 새로 들어오면(PUSH: 메뉴·앱 바로가기·탭 재선택 뒤) 이번 달에서 시작하고, 그 밖(뒤로가기 POP, 같은 화면에서
 * 조건을 바꾼 REPLACE: 화면이 다시 마운트돼도)에는 보던 달을 이어 간다.
 * 새로 들어온 화면은 이번 달을 남겨 둔다: 지난번에 보던 달이 남아 있으면 이번에 상세 갔다 돌아올 때 그 달로 바뀐다.
 */
export function useRememberedMonth(key: string): [string, (month: string) => void] {
  const navigationType = useNavigationType()
  // 처음 그릴 때 한 번만 정한다(이후 값은 store가 준다).
  const [initial] = useState(() => {
    const { months, actions } = useMonthStore.getState()
    const saved = months[key]
    if (navigationType !== NavigationType.Push && saved !== undefined) return saved
    const fresh = currentMonthKey()
    actions.remember(key, fresh)
    return fresh
  })
  const month = useMonthStore((state) => state.months[key]) ?? initial
  const { remember } = useMonthStore((state) => state.actions)
  return [month, (next) => remember(key, next)]
}
