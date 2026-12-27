import { z } from 'zod'

import { currentAppPathname } from './app-path'

/**
 * React Router(BrowserRouter 계열)가 `history.state`에 쓰는 모양 `{ usr, key, idx }`. 라우터의 공개 API가 아니라 내부 구현이라
 * 이 모듈 한 곳에서만 읽고 쓴다(`history.test.ts`가 지금 라우터 버전의 모양을 고정해 둔다: 올렸을 때 바뀌면 테스트가 깨진다).
 * - `usr`: `navigate(path, { state })`의 state
 * - `key`: 항목마다 라우터가 만든 무작위 값(`location.key`). 라우터가 처음 연 항목에는 없고(`location.key`는 `'default'`)
 *   라우터는 그 항목에 `idx: 0`만 더해 둔다
 * - `idx`: 히스토리에서의 위치(첫 항목 0). 위치는 `idx` 하나로 읽는다
 */
export type RouterHistoryState = { usr: unknown; key: string; idx: number }

const routerHistoryStateSchema = z.object({ idx: z.number().int().min(0) })

/** `history.state`의 위치(`idx`). 라우터가 쓴 항목이 아니면 `null`. */
export function routerHistoryIndex(state: unknown): number | null {
  const parsed = routerHistoryStateSchema.safeParse(state)
  return parsed.success ? parsed.data.idx : null
}

/** 라우터를 만들기 전에 히스토리 항목을 미리 쓸 때(첫 주소 처리) 라우터와 같은 모양으로 만든다. */
export const routerHistoryState = (key: string, idx: number): RouterHistoryState => ({ usr: null, key, idx })

/**
 * 현재 히스토리 항목의 위치(`history.state.idx`).
 * WebView는 탭 루트 URL로 열리므로 0이면 더 돌아갈 웹 화면이 없다(앱이 네이티브 뒤로가기를 한다).
 */
export const historyIndex = (): number => routerHistoryIndex(window.history.state) ?? 0

export const canGoBackInHistory = (): boolean => historyIndex() > 0

/** 지금 라우트 주소(접두 `/web` 뺀 경로 + 쿼리). 라우터 경로와 비교한다. 접두 밖이면 빈 경로라 어떤 라우트와도 같지 않다. */
export const currentPath = () => `${currentAppPathname() ?? ''}${window.location.search}`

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

/**
 * 마지막 popstate를 브라우저가 이미 화면 전환 효과와 함께 처리했는지(iOS 가장자리 스와이프 뒤로가기 등).
 * 그때 웹이 자기 뒤로가기 효과를 또 그리면 두 번 움직여 보인다. 지원하지 않는 WebView는 속성이 없어 늘 false(효과 유지).
 * 라우터의 popstate 처리(화면 갱신)는 이 리스너보다 늦게 그려지므로 화면은 이번 이동의 값을 읽는다.
 */
let popHadUAVisualTransition = false
window.addEventListener('popstate', (event) => {
  popHadUAVisualTransition = 'hasUAVisualTransition' in event && event.hasUAVisualTransition
})
export const lastPopHadUAVisualTransition = () => popHadUAVisualTransition

/**
 * 넓은 창 목록·상세 한 묶음의 히스토리 표시(`location.state.split`). 칸 안의 링크가 붙인다(`usePaneLink`, `usePaneNavigate`).
 * - `key`: 묶음에 들어온 첫 항목(목록, 또는 바로 열린 상세)의 `location.key`. 상세를 바꿔도 같아서 넓은 창에서는
 *   화면을 다시 그리지 않고(목록 스크롤·필터·무한 목록 유지) 스크롤 위치도 한 화면으로 다룬다.
 * - `depth`: 묶음이 첫 항목 위에 쌓은 히스토리 수. 목록에서 처음 고르면 push(1), 상세가 열린 채 다른 항목을 고르면
 *   replace(그대로, 칸 안에서 더 들어가 있었으면 1까지 되감은 뒤). 상세 칸 안에서 더 들어가면 push(+1).
 *   목록 칸의 뒤로 버튼이 `1 + depth`칸을 되감아 묶음 밖으로 나간다.
 * 경로·범위 값은 싣지 않는다(키는 라우터가 만든 무작위 값).
 */
export type SplitEntry = { key: string; depth: number }

const splitStateSchema = z.object({ split: z.object({ key: z.string(), depth: z.number().int().min(0) }) })

/** 이 히스토리 항목이 속한 묶음. 표시가 없으면 자기 자신이 묶음의 첫 항목이다. */
export function splitEntryOf(location: { key: string; state: unknown }): SplitEntry {
  const parsed = splitStateSchema.safeParse(location.state)
  return parsed.success ? parsed.data.split : { key: location.key, depth: 0 }
}

/**
 * 화면 하나를 가리키는 키(전환 효과·스크롤 복원 단위). 넓은 창은 목록·상세 묶음 하나가, 좁은 창은 목록과 상세가 각각 한 화면이다.
 * 목록 조건만 바꾼 이동(depth 0, `useReplaceListSearch`)은 좁은 창에서도 같은 화면이다: 펼친 달력·검색어·포커스가 남는다.
 */
export function screenKeyOf(location: { key: string; state: unknown }, expanded: boolean): string {
  const { key, depth } = splitEntryOf(location)
  return expanded || depth === 0 ? key : location.key
}
