import { useLayoutEffect, useRef, useState } from 'react'
import { NavigationType, Outlet, ScrollRestoration, useLocation, useNavigationType } from 'react-router'

import { UnavailableSheetHost } from '@/entities/menu'
import { lastPopHadUAVisualTransition, screenKeyOf, splitEntryOf } from '@/shared/lib/history'
import { useIsExpandedLayout } from '@/shared/lib/use-expanded-layout'
import { cn } from '@/shared/lib/utils'

import { KeepNewScreenAtTop } from './keep-new-screen-at-top'
import { scrollKeyOf } from './scroll-key'
import { useBridgeNavigation } from './use-bridge-navigation'
import { useScreenFocus } from './use-screen-focus'

/** 이동 종류별 들어오는 화면의 효과. REPLACE와 브라우저가 이미 효과를 보여 준 뒤로가기(iOS 스와이프)는 움직이지 않는다. */
function pageAnimation(navigationType: NavigationType): string {
  if (navigationType === NavigationType.Push) return 'animate-page-push'
  if (navigationType === NavigationType.Pop && !lastPopHadUAVisualTransition()) return 'animate-page-pop'
  return ''
}

/**
 * 모든 화면의 틀. 화면 전환은 들어오는 화면만 짧게 미끄러뜨린다(PUSH는 오른쪽에서, 뒤로가기(POP)는 왼쪽에서).
 * 첫 화면과 REPLACE, 브라우저가 이미 전환 효과를 보여 준 뒤로가기(iOS 스와이프)는 움직이지 않는다.
 *
 * 화면은 히스토리 항목이 아니라 `screenKeyOf` 단위로 새로 그린다: 넓은 창의 목록·상세 묶음은 주소가 바뀌어도 한 화면이라
 * 목록을 다시 마운트하지 않고 전체가 미끄러지지도 않는다(상세 칸만 바뀐다, `ListDetailLayout`).
 * 접기·펼치기·회전으로 배치만 바뀌면(주소 그대로) 화면을 다시 그리지 않는다: 열린 시트와 넣던 값이 남아야 하고,
 * 펼치는 도중 폭이 잠깐 기준(840px)을 넘었다 돌아오는 기기도 있다.
 * 이동한 뒤 포커스는 새 화면 제목(뒤로가기면 보던 행)으로 옮긴다(`useScreenFocus`).
 * 스크롤 위치는 `ScrollRestoration`이 화면·배치별로 되돌린다(`scrollKeyOf`). 넓은 창 목록·상세에서 상세를 바꾸거나 닫아도
 * 목록(창 스크롤)이 제자리에 있다.
 */
export function RootLayout() {
  useBridgeNavigation()
  const location = useLocation()
  const navigationType = useNavigationType()
  const expanded = useIsExpandedLayout()

  // 직전에 그린 주소를 기억해 이번 이동이 새 화면인지 지금 배치로 가린다(렌더 중 상태 조정, effect 없이 한 번에 그린다).
  const [shown, setShown] = useState({ location, screenKey: 0, animation: '' })
  if (shown.location.key !== location.key) {
    const moved = screenKeyOf(shown.location, expanded) !== screenKeyOf(location, expanded)
    setShown({
      location,
      screenKey: moved ? shown.screenKey + 1 : shown.screenKey,
      animation: moved ? pageAnimation(navigationType) : '',
    })
  }
  const { screenKey } = shown

  // 상세를 연 채 배치가 바뀌면 창 스크롤의 주인이 바뀐다(좁은 창은 상세, 넓은 창은 목록). 다른 화면의 값이므로 맨 위로 둔다.
  const inDetail = splitEntryOf(location).depth > 0
  const shownExpanded = useRef(expanded)
  useLayoutEffect(() => {
    if (shownExpanded.current !== expanded && inDetail) window.scrollTo(0, 0)
    shownExpanded.current = expanded
  }, [expanded, inDetail])

  const screen = useRef<HTMLDivElement>(null)
  useScreenFocus(screen, screenKey)

  return (
    <>
      {/*
        전환 애니메이션(translateX)이 끝난 뒤에도 브라우저가 넘침 영역을 늦게 갱신해 문서 폭이 24px 넓게 남을 수 있다
        (헤드리스 Chrome 375px에서 399px, 그 상태에서 연 시트가 오른쪽으로 밀림). 움직이는 화면의 바깥 틀에서 가로만 잘라 둔다
        (움직이는 요소 자신에 두면 자기 transform은 잘리지 않는다). hidden은 스크롤 컨테이너가 되어 안쪽 sticky
        (헤더·검색칸·하단 버튼)를 깨므로 clip을 쓴다.
      */}
      <div className="overflow-x-clip">
        <div key={screenKey} ref={screen} className={cn('min-h-dvh', shown.animation)}>
          <Outlet />
        </div>
      </div>
      <UnavailableSheetHost />
      <ScrollRestoration getKey={scrollKeyOf} />
      <KeepNewScreenAtTop screenKey={screenKey} locationKey={location.key} />
    </>
  )
}
