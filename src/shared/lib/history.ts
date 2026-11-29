/**
 * 현재 히스토리 항목의 위치. React Router(BrowserRouter 계열)가 `history.state.idx`에 기록한다.
 * WebView는 탭 루트 URL로 열리므로 0이면 더 돌아갈 웹 화면이 없다(앱이 네이티브 뒤로가기를 한다).
 */
export function historyIndex(): number {
  const state: unknown = window.history.state
  if (typeof state === 'object' && state !== null && 'idx' in state && typeof state.idx === 'number') {
    return state.idx
  }
  return 0
}

export const canGoBackInHistory = (): boolean => historyIndex() > 0
