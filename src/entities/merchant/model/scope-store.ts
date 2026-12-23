import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import { postToApp, scopePathSchema } from '@/shared/bridge'

import { dummyScopeName } from '../api/merchant-dummy'

import { SCOPE_LEVELS, type ScopeLevel, type ScopeSelection } from './scope'

/**
 * 고른 범위(메모리 전용). 브라우저 저장소·URL·로그에 남기지 않는다(가맹점 이름·ID가 들어 있다).
 * 탭(거래·정산·전체메뉴)은 WebView가 따로라 앱을 거쳐 맞춘다(README "앱 ↔ 웹 브리지"):
 * - 웹 → 앱: 화면에서 고르면(`useSelectScope`) `scope.select { path }`를 보낸다.
 * - 앱 → 웹: `scope { path }`를 받으면 `applyScopeFromApp`으로 반영한다(다시 보내지 않는다, 같은 값이면 무시).
 * - `auth.cleared`면 `clearScope`로 지운다. 기본값은 계정 전체(`null` = 경로 "all").
 */
const ALL = 'all'

const initialState = { selected: null as ScopeSelection | null }

const useScopeStore = create(
  combine(initialState, (set) => ({
    actions: {
      select: (selected: ScopeSelection | null) => set({ selected }),
    },
  })),
)

/** 고른 범위 → 브리지 경로. 형식(`scopePathSchema`)에 맞지 않는 ID면 `null`(보내지 않는다). */
function toScopePath(selected: ScopeSelection | null): string | null {
  const path = selected ? `${selected.level}:${selected.id}` : ALL
  return scopePathSchema.safeParse(path).success ? path : null
}

const isScopeLevel = (value: string): value is ScopeLevel => (SCOPE_LEVELS as readonly string[]).includes(value)

/**
 * 브리지 경로 → 고른 범위. `"all"`이면 `null`. 모르는 단계·ID면 `undefined`(메시지를 버린다).
 * 이름은 경로에 없으므로 범위 데이터에서 찾는다.
 * TODO(서버 계약 뒤): 지금은 범위 데이터가 앱 안에서도 더미라 더미에서 찾는다. 서버 범위 API가 생기면 거기서 찾는다.
 */
function fromScopePath(path: string): ScopeSelection | null | undefined {
  if (!scopePathSchema.safeParse(path).success) return undefined
  if (path === ALL) return null
  const colon = path.indexOf(':')
  if (colon <= 0) return undefined
  const level = path.slice(0, colon)
  const id = path.slice(colon + 1)
  if (!isScopeLevel(level) || id.length === 0) return undefined
  // 이름을 찾을 범위 데이터가 운영 빌드에는 없다: 모르는 ID처럼 버린다.
  const name = import.meta.env.PROD ? null : dummyScopeName(level, id)
  return name === null ? undefined : { level, id, name }
}

/** 앱이 보낸 범위를 반영한다(앱에 되돌려 보내지 않는다). 지금 값과 같거나 모르는 값이면 아무것도 하지 않는다. */
export function applyScopeFromApp(path: string): void {
  if (path === (toScopePath(useScopeStore.getState().selected) ?? '')) return
  const selected = fromScopePath(path)
  if (selected === undefined) return
  useScopeStore.getState().actions.select(selected)
}

/** 로그아웃(`auth.cleared`) 때 지운다. 다음 사용자에게 이전 범위가 남지 않게. */
export function clearScope(): void {
  useScopeStore.getState().actions.select(null)
}

export const useScopeSelection = () => useScopeStore((store) => store.selected)

/**
 * 화면에서 범위를 고를 때 쓴다: store에 넣고 앱에 `scope.select`를 보내 다른 탭과 맞춘다.
 * 같은 값이면 보내지 않는다. 이동·메시지 연타 방지는 부르는 쪽(버튼)이 `tryAcquireNavigation()`으로 한다.
 */
function selectScope(selected: ScopeSelection | null): void {
  const before = toScopePath(useScopeStore.getState().selected)
  useScopeStore.getState().actions.select(selected)
  const path = toScopePath(selected)
  if (path !== null && path !== before) postToApp('scope.select', { path })
}

/** 반환 함수는 늘 같은 참조다(effect 의존성에 넣어도 된다). */
export const useSelectScope = () => selectScope
