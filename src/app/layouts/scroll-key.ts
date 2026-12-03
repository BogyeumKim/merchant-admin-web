import type { Location } from 'react-router'

import { screenKeyOf } from '@/shared/lib/history'
import { isExpandedLayout } from '@/shared/lib/use-expanded-layout'

/**
 * 저장한 스크롤 위치의 세대. `tab.reselect`가 탭 루트로 되감으면 올린다: 탭 재선택은 "뒤로가기"가 아니라
 * "탭을 처음 상태로"라서 루트를 떠날 때 저장한 위치를 되살리지 않고 맨 위에서 보여 준다.
 * 되감은 뒤에 남는 히스토리는 루트 하나뿐이라 이전 세대 값은 다시 쓸 일이 없다.
 */
let generation = 0

export function forgetScrollPositions() {
  generation += 1
}

/**
 * `ScrollRestoration`의 키 = 세대 + 배치 + 화면(`screenKeyOf`).
 * 라우터는 떠날 때 그때 배치의 키로 저장하고 도착할 때 지금 배치의 키로 찾는다. 배치를 키에 넣어 두면 접기·펼치기 사이에
 * 다른 배치(두 칸 격자 ↔ 한 칸 목록)에서 잰 위치를 되살리지 않고 맨 위에서 시작한다(같은 화면이라도 높이·순서가 다르다).
 * 키는 라우터가 만든 무작위 값이라 경로가 저장되지 않는다.
 */
export function scrollKeyOf(location: Location): string {
  const expanded = isExpandedLayout()
  return `${generation}:${expanded ? 'expanded' : 'compact'}:${screenKeyOf(location, expanded)}`
}
