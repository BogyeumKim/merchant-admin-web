import { useState } from 'react'
import { NavigationType, useNavigationType } from 'react-router'
import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import type { DepositReportKind, SettlementStatus } from '@/entities/settlement'

/** 정산 달력 아래 입금 상태 탭. */
export type CalendarTab = 'all' | SettlementStatus

/**
 * 정산 탭 기간 화면이 보던 기간(메모리만. URL·저장소에 두지 않는다: 기간은 화면 상태라는 규칙).
 * 상세로 들어갔다 뒤로 돌아오면 화면이 다시 마운트되므로, 보던 달을 여기 남겨 두었다가 되돌린다.
 * - 달 키 `YYYY-MM`, 부가세 신고 기간 키 `YYYY-1|2`.
 */
type Remembered = {
  calendar: { month: string; tab: CalendarTab }
  depositReport: { month: string; kind: DepositReportKind }
  vatReport: string
}

const initialState: { values: Partial<Remembered> } = { values: {} }

const usePeriodStore = create(
  combine(initialState, (set) => ({
    actions: {
      remember: <K extends keyof Remembered>(screen: K, value: Remembered[K]) =>
        set((state) => ({ values: { ...state.values, [screen]: value } })),
    },
  })),
)

/**
 * 화면 기간 상태. 뒤로가기(POP)로 돌아오면 보던 기간, 앞으로 새로 들어오면(메뉴·앱 바로가기) 기본값(이번 달)에서 시작한다.
 * 그래서 탭 재선택으로 탭 루트에 갔다가 다시 들어와도 이번 달부터 보인다.
 */
export function useRememberedPeriod<K extends keyof Remembered>(screen: K, initial: () => Remembered[K]) {
  const navigationType = useNavigationType()
  const { remember } = usePeriodStore((state) => state.actions)
  const [value, setValue] = useState<Remembered[K]>(() => {
    const { values, actions } = usePeriodStore.getState()
    const saved = values[screen]
    if (navigationType === NavigationType.Pop && saved !== undefined) return saved
    // 새로 들어온 화면은 기본값을 남겨 둔다: 지난번에 보던 달이 남아 있으면 이번에 상세 갔다 돌아올 때 그 달로 바뀐다.
    const fresh = initial()
    actions.remember(screen, fresh)
    return fresh
  })
  const change = (next: Remembered[K]) => {
    remember(screen, next)
    setValue(next)
  }
  return [value, change] as const
}
