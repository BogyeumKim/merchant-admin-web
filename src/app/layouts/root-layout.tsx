import { NavigationType, Outlet, ScrollRestoration, useLocation, useNavigationType } from 'react-router'

import { UnavailableSheetHost } from '@/entities/menu'
import { cn } from '@/shared/lib/utils'

import { useBridgeNavigation } from './use-bridge-navigation'

/**
 * 모든 화면의 틀. 화면 전환은 들어오는 화면만 짧게 미끄러뜨린다(PUSH는 오른쪽에서, 뒤로가기(POP)는 왼쪽에서).
 * 첫 화면(`key === 'default'`)과 REPLACE는 움직이지 않는다. 스크롤 위치는 `ScrollRestoration`이 화면별로 되돌린다.
 */
export function RootLayout() {
  useBridgeNavigation()
  const location = useLocation()
  const navigationType = useNavigationType()

  const isInitial = location.key === 'default'
  const animation =
    isInitial || navigationType === NavigationType.Replace
      ? ''
      : navigationType === NavigationType.Push
        ? 'animate-page-push'
        : 'animate-page-pop'

  return (
    <>
      <div key={location.key} className={cn('min-h-dvh', animation)}>
        <Outlet />
      </div>
      <UnavailableSheetHost />
      <ScrollRestoration />
    </>
  )
}
