import { NavigationType, Outlet, ScrollRestoration, useLocation, useNavigationType } from 'react-router'

import { UnavailableSheetHost } from '@/entities/menu'
import { lastPopHadUAVisualTransition } from '@/shared/lib/history'
import { cn } from '@/shared/lib/utils'

import { useBridgeNavigation } from './use-bridge-navigation'

/**
 * 모든 화면의 틀. 화면 전환은 들어오는 화면만 짧게 미끄러뜨린다(PUSH는 오른쪽에서, 뒤로가기(POP)는 왼쪽에서).
 * 첫 화면(`key === 'default'`)과 REPLACE, 브라우저가 이미 전환 효과를 보여 준 뒤로가기(iOS 스와이프)는 움직이지 않는다.
 * 스크롤 위치는 `ScrollRestoration`이 화면별로 되돌린다.
 */
export function RootLayout() {
  useBridgeNavigation()
  const location = useLocation()
  const navigationType = useNavigationType()

  const isInitial = location.key === 'default'
  const animation =
    isInitial ||
    navigationType === NavigationType.Replace ||
    (navigationType === NavigationType.Pop && lastPopHadUAVisualTransition())
      ? ''
      : navigationType === NavigationType.Push
        ? 'animate-page-push'
        : 'animate-page-pop'

  return (
    <>
      {/*
        전환 애니메이션(translateX)이 끝난 뒤에도 브라우저가 넘침 영역을 늦게 갱신해 문서 폭이 1.5rem 넓게 남을 수 있다
        (헤드리스 Chrome 375px에서 399px, 그 상태에서 연 시트가 오른쪽으로 밀림). 움직이는 화면의 바깥 틀에서 가로만 잘라 둔다
        (움직이는 요소 자신에 두면 자기 transform은 잘리지 않는다). hidden은 스크롤 컨테이너가 되어 안쪽 sticky
        (헤더·검색칸·하단 버튼)를 깨므로 clip을 쓴다.
      */}
      <div className="overflow-x-clip">
        <div key={location.key} className={cn('min-h-dvh', animation)}>
          <Outlet />
        </div>
      </div>
      <UnavailableSheetHost />
      <ScrollRestoration />
    </>
  )
}
