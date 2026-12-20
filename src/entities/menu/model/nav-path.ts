import { isItemId } from '@/shared/lib/item-id'

import type { MenuSection, TabId } from './catalog'

/**
 * 앱이 보낸 `nav.open` 경로와 WebView 첫 주소를 검증하는 **순수 함수**.
 * 허용하는 모양은 카탈로그에서 자동으로 나온다(단일 출처): `/<tab>`, `/<tab>/<menuId>`, `/<tab>/<menuId>/<itemId>`.
 * - tab은 이 WebView의 탭만 받는다(다른 탭 경로는 거부). menuId는 그 탭의 `page` 항목만 받는다(설정·로그아웃 같은 action 제외).
 *   itemId는 `[A-Za-z0-9_-]{1,64}`(`shared/lib/item-id`, 상세 API 호출 앞에서도 같은 규칙으로 거른다).
 * - 512자 이하, RFC 3986 문자만. `//`, `#`, `\`, 공백·제어 문자, 점 세그먼트, 인코딩 우회(`%2e`·`%2f`·`%5c`·`%25`·제어 문자)는
 *   대소문자 구분 없이 거부한다. 경로 부분에는 `%`·`.`를 아예 받지 않는다.
 * - 쿼리는 허용한 키만 남기고(`NAV_QUERY`, 이 순서로 다시 조립) 나머지 키는 버린다.
 * - 예전 메뉴 id(`aliases`)는 지금 메뉴 id로 바꿔 돌려준다(`/settlement/calendar` → `/settlement/history`).
 * 통과하면 다시 조립한 경로(원문이 아님)를, 아니면 `null`을 돌려준다. 거부 이유는 돌려주지 않는다(로그 금지).
 */
export const NAV_PATH_MAX = 512
export const NAV_PERIODS = ['today', 'week', 'month'] as const
type NavPeriod = (typeof NAV_PERIODS)[number]

const RFC3986 = /^[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+$/
const ENCODED_BYPASS = /%(2e|2f|5c|25|[01][0-9a-f]|7f)/i

type CatalogLike = Record<TabId, { sections: readonly MenuSection[] }>

/** 탭의 `page` 메뉴 id(허용 목록의 근거). 카탈로그가 바뀌면 그대로 따라간다. */
export function pageMenuIds(catalog: CatalogLike, tab: TabId): ReadonlySet<string> {
  return new Set(menuIdAliases(catalog, tab).values())
}

/**
 * 주소에 올 수 있는 메뉴 id → 실제 메뉴 id. `page` 메뉴 자기 id와 예전 id(`aliases`, 합쳐서 없어진 메뉴)를 함께 담는다.
 * 별칭이 다른 메뉴의 id와 같으면 메뉴 자기 id가 이긴다.
 */
function menuIdAliases(catalog: CatalogLike, tab: TabId): ReadonlyMap<string, string> {
  const ids = new Map<string, string>()
  const pages = catalog[tab].sections.flatMap((section) => section.items.filter((item) => item.kind === 'page'))
  for (const item of pages) for (const alias of item.aliases ?? []) ids.set(alias, item.id)
  for (const item of pages) ids.set(item.id, item.id)
  return ids
}

/**
 * 주소에 온 메뉴 id(예전 id 포함)를 지금 메뉴 id로 바꾼다(`calendar` → `history`). 그 탭의 `page` 메뉴가 아니면 `null`.
 * 경로 전체 검증은 `resolveNavPath`가 하고, 이 함수는 화면 안에서 예전 id를 알아봐야 할 때(예: 정산 화면 고르기) 쓴다.
 */
export function canonicalMenuId(catalog: CatalogLike, tab: TabId, id: string): string | null {
  return menuIdAliases(catalog, tab).get(id) ?? null
}

const isNavPeriod = (value: string): value is NavPeriod => (NAV_PERIODS as readonly string[]).includes(value)

/**
 * `nav.open`이 넘길 수 있는 쿼리 키와 값 검사. 범위·가맹점 ID처럼 개인·권한 정보가 될 값은 여기 두지 않는다(`scope`로만).
 * - period: 목록 기간 프리셋.
 * - status: 목록 상태 필터(예: 홈 "처리 중인 취소 요청" → `status=processing`). 여기서는 모양만 본다(영문 소문자로 시작하는
 *   영문 32자 이하). 어떤 값이 그 목록의 상태인지는 목록 화면이 자기 상태 목록(`ListKind.statuses`)으로 다시 걸러 모르는 값은 무시한다.
 */
const NAV_QUERY: readonly { key: string; accepts: (value: string) => boolean }[] = [
  { key: 'period', accepts: isNavPeriod },
  { key: 'status', accepts: (value) => /^[a-z][A-Za-z]{0,31}$/.test(value) },
]

/** 같은 키가 여러 번이면 첫 값만 본다(URLSearchParams.get과 같은 규칙). 디코드하지 않으므로 인코딩한 키는 모르는 키다. */
function firstValue(query: string, key: string): string | null {
  for (const part of query.split('&')) {
    const eq = part.indexOf('=')
    if (eq !== -1 && part.slice(0, eq) === key) return part.slice(eq + 1)
  }
  return null
}

export function resolveNavPath(raw: unknown, tab: TabId, catalog: CatalogLike): string | null {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > NAV_PATH_MAX) return null
  if (!RFC3986.test(raw)) return null
  if (raw.includes('#') || raw.includes('//') || ENCODED_BYPASS.test(raw)) return null

  const queryStart = raw.indexOf('?')
  const pathPart = queryStart === -1 ? raw : raw.slice(0, queryStart)
  const query = queryStart === -1 ? '' : raw.slice(queryStart + 1)
  if (!pathPart.startsWith('/') || pathPart.includes('%') || pathPart.includes('.')) return null

  const segments = pathPart.slice(1).split('/')
  const [first, rawMenuId, itemId] = segments
  if (segments.length > 3 || first !== tab) return null
  const menuId = rawMenuId === undefined ? undefined : menuIdAliases(catalog, tab).get(rawMenuId)
  if (rawMenuId !== undefined && menuId === undefined) return null
  if (itemId !== undefined && !isItemId(itemId)) return null

  const kept = NAV_QUERY.flatMap(({ key, accepts }) => {
    const value = firstValue(query, key)
    return value !== null && accepts(value) ? [`${key}=${value}`] : []
  })

  const path = [first, menuId, itemId].filter((segment) => segment !== undefined).join('/')
  return `/${path}${kept.length > 0 ? `?${kept.join('&')}` : ''}`
}
