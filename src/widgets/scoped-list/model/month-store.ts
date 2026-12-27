import { useState } from 'react'
import { NavigationType, useNavigationType } from 'react-router'
import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import { monthKeyOf, todayKey } from '@/shared/lib/date'

/** 이번 달 키(`YYYY-MM`, 한국 날짜). */
export const currentMonthKey = () => monthKeyOf(todayKey())

/**
 * 목록 화면이 보던 모습(월별 목록의 달, 달력 펼침). 메모리에만 둔다: 달은 주소·저장소에 넣지 않는다(정산 화면 규칙).
 * 다른 조건은 주소에 있어 상세에 갔다 와도 남지만, 좁은 창에서는 목록 화면이 다시 마운트되므로 여기 남겨 둔다.
 */
const initialState: { views: Partial<Record<string, string>> } = { views: {} }

const useViewStore = create(
  combine(initialState, (set) => ({
    actions: {
      remember: (key: string, view: string) => set((state) => ({ views: { ...state.views, [key]: view } })),
    },
  })),
)

/**
 * 보던 모습. 앞으로 새로 들어오면(PUSH: 메뉴·앱 바로가기·탭 재선택 뒤) `fresh`에서 시작하고, 그 밖(뒤로가기 POP, 같은 화면에서
 * 조건을 바꾼 REPLACE: 화면이 다시 마운트돼도)에는 보던 값을 이어 간다.
 * 새로 들어온 화면은 `fresh`를 남겨 둔다: 지난번 값이 남아 있으면 이번에 상세 갔다 돌아올 때 그 값으로 바뀐다.
 */
export function useRememberedView(key: string, fresh: string): [string, (view: string) => void] {
  const navigationType = useNavigationType()
  // 처음 그릴 때 한 번만 정한다(이후 값은 store가 준다).
  const [initial] = useState(() => {
    const { views, actions } = useViewStore.getState()
    const saved = views[key]
    if (navigationType !== NavigationType.Push && saved !== undefined) return saved
    actions.remember(key, fresh)
    return fresh
  })
  const view = useViewStore((state) => state.views[key]) ?? initial
  const { remember } = useViewStore((state) => state.actions)
  return [view, (next) => remember(key, next)]
}

/** 보던 달. 새로 들어오면 이번 달. 키는 목록 종류 제목(종류마다 따로 기억한다). */
export const useRememberedMonth = (key: string) => useRememberedView(key, currentMonthKey())
