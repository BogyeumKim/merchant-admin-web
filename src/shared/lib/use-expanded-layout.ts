import { useSyncExternalStore } from 'react'

/**
 * 넓은 창(목록·상세 두 칸)의 기준: Material 3 창 크기 'Expanded'(840dp 이상).
 * Android window size class처럼 창 폭(CSS px = dp)만 보고 글꼴 배율과 무관하다. 큰 글씨는 배치를 바꾸지 않고
 * 각 칸 안에서 카드가 아래로 내려가거나 줄이 바뀌는 것으로 대응한다. 판단은 MUI `useMediaQuery`·Mantine과 같은 `matchMedia`.
 * 펼친 Fold(816px)는 좁은 쪽, 펼친 Duo(950px 안팎)·태블릿 가로는 넓은 쪽.
 */
const expandedQuery = window.matchMedia('(min-width: 840px)')

function subscribe(listener: () => void) {
  expandedQuery.addEventListener('change', listener)
  return () => expandedQuery.removeEventListener('change', listener)
}

/** 지금 넓은 창인지(렌더 밖: 스크롤 복원 키 등). */
export const isExpandedLayout = (): boolean => expandedQuery.matches

/** 넓은 창(두 칸)인지. 회전·접기·펼치기로 기준을 넘나들 때 다시 그린다. */
export const useIsExpandedLayout = (): boolean => useSyncExternalStore(subscribe, isExpandedLayout)
