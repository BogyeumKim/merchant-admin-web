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

/** 지금 주소(경로 + 쿼리). */
export const currentPath = () => `${window.location.pathname}${window.location.search}`

/** 히스토리를 n칸 되감고 브라우저가 옮겨 갈 때(popstate)까지 기다린다. 오지 않으면 1초 뒤 그냥 진행한다. */
export function goBackAndWait(go: (delta: number) => unknown, steps: number): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener('popstate', done)
      window.clearTimeout(timer)
      resolve()
    }
    const timer = window.setTimeout(done, 1000)
    window.addEventListener('popstate', done)
    go(-steps)
  })
}
