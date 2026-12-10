import { MENU_CATALOG, resolveNavPath, tabOfPath, tabRootPath, type TabId } from '@/entities/menu'
import { currentAppPathname, toDocumentPath } from '@/shared/lib/app-path'

/**
 * 앱이 탭 안 화면을 여는 두 경로: 첫 주소(WebView를 `path?theme&lang`으로 엶)와 `nav.open { path }` 메시지.
 * 둘 다 같은 순수 함수(`resolveNavPath`)로 검증하고, 통과한 **다시 조립한 경로**만 연다.
 * 거부하면 아무것도 하지 않는다: 앱에 응답하지 않고 로그도 남기지 않는다(경로·거부 이유를 어디에도 싣지 않는다).
 */

/** 이 WebView의 탭. 첫 주소에서 정한다(앱은 탭마다 WebView를 따로 연다). 다른 탭 경로는 열지 않는다. */
let homeTab: TabId | null = null
/** 라우터가 준비되기 전(토큰 대기 중 등)에 온 `nav.open`. 마지막 하나만 둔다. */
let pending: string | null = null
let executor: ((target: string) => void) | null = null

const currentTab = (): TabId | null => homeTab ?? tabOfPath(currentAppPathname() ?? '')

const hasHistoryIdx = (state: unknown): boolean =>
  typeof state === 'object' && state !== null && 'idx' in state && typeof state.idx === 'number'

/**
 * React 렌더·라우터 생성보다 먼저 한 번 부른다(`main.tsx`, 초기 표시값 처리 **뒤**).
 * - 탭 경로가 아니면(`/` 등) 손대지 않는다: 라우터가 처리한다.
 * - 검증을 통과하지 못하면 탭 루트로 replace.
 * - 통과한 상세 경로면 히스토리 맨 아래에 탭 루트를 넣는다(뒤로가기 → 탭 루트, `nav.state.canGoBack = true`).
 *   새로고침처럼 이미 라우터 히스토리(`state.idx`)가 있으면 넣지 않는다.
 * history.state는 React Router 모양(`{ usr, key, idx }`)으로 쓴다. 첫 화면 key가 'default'여야 첫 화면 전환 효과가 없다.
 * 검증·비교는 라우트 경로(접두 `/web` 뺀 것)로 하고, 주소에 쓸 때만 `toDocumentPath`로 접두를 붙인다.
 */
export function adoptInitialPathFromUrl(): void {
  const pathname = currentAppPathname()
  if (pathname === null) return
  const { search, hash } = window.location
  const tab = tabOfPath(pathname)
  if (!tab) return
  homeTab = tab

  const root = tabRootPath(tab)
  const current = `${pathname}${search}${hash}`
  const target = resolveNavPath(current, tab, MENU_CATALOG)
  const state: unknown = window.history.state

  if (target === null || target.split('?')[0] === root) {
    if (current !== root) window.history.replaceState(state, '', toDocumentPath(root))
    return
  }
  if (hasHistoryIdx(state)) {
    if (current !== target) window.history.replaceState(state, '', toDocumentPath(target))
    return
  }
  window.history.replaceState({ usr: null, key: 'tab-root', idx: 0 }, '', toDocumentPath(root))
  window.history.pushState({ usr: null, key: 'default', idx: 1 }, '', toDocumentPath(target))
}

/** 앱 메시지 `nav.open`(스키마 검증 뒤). 라우터 준비 전이면 마지막 하나만 보관한다. */
export function receiveNavOpen(raw: string): void {
  const tab = currentTab()
  if (!tab) return
  const target = resolveNavPath(raw, tab, MENU_CATALOG)
  if (target === null) return
  if (executor) executor(target)
  else pending = target
}

/** 라우터 안(`useBridgeNavigation`)에서 실행기를 건다. 보관한 요청이 있으면 바로 실행한다. 반환 함수로 해제한다. */
export function registerNavOpenExecutor(run: (target: string) => void): () => void {
  executor = run
  if (pending !== null) {
    const target = pending
    pending = null
    run(target)
  }
  return () => {
    if (executor === run) executor = null
  }
}

/** 로그아웃(`auth.cleared`) 때 보관한 요청을 버린다(다음 사용자에게 이어지지 않게). */
export function dropPendingNavOpen(): void {
  pending = null
}
