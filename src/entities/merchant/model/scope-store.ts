import { create } from 'zustand'
import { combine } from 'zustand/middleware'

import { ApiError } from '@/shared/api'
import { postToApp, scopePathSchema } from '@/shared/bridge'

import { fetchMerchant } from '../api/merchant-detail-api'
import { fetchScopeNodes, SCOPE_NODE_MAX_SIZE } from '../api/scope-node-api'

import { SCOPE_LEVELS, type ScopeFilter, type ScopeLevel, type ScopeSelection } from './scope'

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

/** 브리지 경로 → 단계·ID. `"all"`이면 `null`, 형식이 틀리면 `undefined`(메시지를 버린다). */
function fromScopePath(path: string): ScopeFilter | null | undefined {
  if (!scopePathSchema.safeParse(path).success) return undefined
  if (path === ALL) return null
  const colon = path.indexOf(':')
  if (colon <= 0) return undefined
  const level = path.slice(0, colon)
  const id = path.slice(colon + 1)
  return isScopeLevel(level) && id.length > 0 ? { level, id } : undefined
}

/**
 * 메시지에는 이름이 없어 서버에서 찾는다. 이 계정이 볼 수 없는 ID면 `null`.
 * shortcut: 한 단계가 50개를 넘고 그 안에 없으면 ID를 이름으로 쓴다. 이름을 ID로 찾는 API가 생기면 바꾼다.
 */
async function findScopeName({ level, id }: ScopeFilter): Promise<string | null> {
  try {
    if (level === 'mid') return (await fetchMerchant(id)).merchantName ?? id
    const { items, totalCount } = await fetchScopeNodes({ level, size: SCOPE_NODE_MAX_SIZE })
    return items.find((node) => node.id === id)?.name ?? (totalCount > items.length ? id : null)
  } catch (error) {
    return error instanceof ApiError && error.code === 'MERCHANT_NOT_FOUND' ? null : id
  }
}

/** 마지막으로 받은 범위만 반영한다: 이름을 찾는 동안 새 메시지·화면 선택·로그아웃이 오면 앞의 것은 버린다. */
let latest = 0

/** 앱이 보낸 범위를 반영한다(앱에 되돌려 보내지 않는다). 지금 값과 같거나 볼 수 없는 값이면 아무것도 하지 않는다. */
export async function applyScopeFromApp(path: string): Promise<void> {
  const turn = ++latest
  if (path === (toScopePath(useScopeStore.getState().selected) ?? '')) return
  const scope = fromScopePath(path)
  if (scope === undefined) return
  const name = scope && (await findScopeName(scope))
  if (turn !== latest) return
  if (scope === null) useScopeStore.getState().actions.select(null)
  else if (name !== null) useScopeStore.getState().actions.select({ ...scope, name })
}

/** 로그아웃(`auth.cleared`) 때 지운다. 다음 사용자에게 이전 범위가 남지 않게. */
export function clearScope(): void {
  latest += 1
  useScopeStore.getState().actions.select(null)
}

export const useScopeSelection = () => useScopeStore((store) => store.selected)

/**
 * 화면에서 범위를 고를 때 쓴다: store에 넣고 앱에 `scope.select`를 보내 다른 탭과 맞춘다.
 * 같은 값이면 보내지 않는다. 이동·메시지 연타 방지는 부르는 쪽(버튼)이 `tryAcquireNavigation()`으로 한다.
 */
function selectScope(selected: ScopeSelection | null): void {
  latest += 1
  const before = toScopePath(useScopeStore.getState().selected)
  useScopeStore.getState().actions.select(selected)
  const path = toScopePath(selected)
  if (path !== null && path !== before) postToApp('scope.select', { path })
}

/** 반환 함수는 늘 같은 참조다(effect 의존성에 넣어도 된다). */
export const useSelectScope = () => selectScope
