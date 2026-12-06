import { postToApp } from '@/shared/bridge'

import { MENU_CATALOG, type TabId } from './catalog'
import { resolveNavPath } from './nav-path'

/**
 * 다른 탭 WebView의 화면을 앱에 열어 달라고 한다(`nav.openTab`). 보내기 전에 대상 탭 기준으로 `resolveNavPath`를 돌려
 * 통과한 **다시 조립한 경로**만 싣는다. 통과하지 못하면 보내지 않고 `false`(경로는 로그·`error.report`에 싣지 않는다).
 * 앱이 아직 이 메시지를 모르면 아무 일도 일어나지 않는다. 연타 잠금(`tryAcquireNavigation`)은 부르는 쪽이 건다.
 * 탭 값은 브리지 계약의 `AppTab`과 같아야 한다(어긋나면 아래 `postToApp`에서 컴파일 에러).
 */
export function openInTab(tab: TabId, path: string): boolean {
  const target = resolveNavPath(path, tab, MENU_CATALOG)
  if (target === null) return false
  postToApp('nav.openTab', { tab, path: target })
  return true
}
