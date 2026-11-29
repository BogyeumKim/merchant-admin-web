import type { MenuSection, TabId } from './catalog'

/**
 * 앱이 보낸 `nav.open` 경로와 WebView 첫 주소를 검증하는 **순수 함수**.
 * 허용하는 모양은 카탈로그에서 자동으로 나온다(단일 출처): `/<tab>`, `/<tab>/<menuId>`, `/<tab>/<menuId>/<itemId>`.
 * - tab은 이 WebView의 탭만 받는다(다른 탭 경로는 거부). menuId는 그 탭의 `page` 항목만 받는다(설정·로그아웃 같은 action 제외).
 *   itemId는 `[A-Za-z0-9_-]{1,64}`.
 * - 512자 이하, RFC 3986 문자만. `//`, `#`, `\`, 공백·제어 문자, 점 세그먼트, 인코딩 우회(`%2e`·`%2f`·`%5c`·`%25`·제어 문자)는
 *   대소문자 구분 없이 거부한다. 경로 부분에는 `%`·`.`를 아예 받지 않는다.
 * - 쿼리는 `period=today|week|month`만 남기고 나머지 키는 버린다.
 * 통과하면 다시 조립한 경로(원문이 아님)를, 아니면 `null`을 돌려준다. 거부 이유는 돌려주지 않는다(로그 금지).
 */
export const NAV_PATH_MAX = 512
export const NAV_PERIODS = ['today', 'week', 'month'] as const
type NavPeriod = (typeof NAV_PERIODS)[number]

const RFC3986 = /^[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+$/
const ENCODED_BYPASS = /%(2e|2f|5c|25|[01][0-9a-f]|7f)/i
const ITEM_ID = /^[A-Za-z0-9_-]{1,64}$/

type CatalogLike = Record<TabId, { sections: readonly MenuSection[] }>

/** 탭의 `page` 메뉴 id(허용 목록의 근거). 카탈로그가 바뀌면 그대로 따라간다. */
export function pageMenuIds(catalog: CatalogLike, tab: TabId): ReadonlySet<string> {
  const ids = new Set<string>()
  for (const section of catalog[tab].sections) {
    for (const item of section.items) if (item.kind === 'page') ids.add(item.id)
  }
  return ids
}

const isNavPeriod = (value: string): value is NavPeriod => (NAV_PERIODS as readonly string[]).includes(value)

export function resolveNavPath(raw: unknown, tab: TabId, catalog: CatalogLike): string | null {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > NAV_PATH_MAX) return null
  if (!RFC3986.test(raw)) return null
  if (raw.includes('#') || raw.includes('//') || ENCODED_BYPASS.test(raw)) return null

  const queryStart = raw.indexOf('?')
  const pathPart = queryStart === -1 ? raw : raw.slice(0, queryStart)
  const query = queryStart === -1 ? '' : raw.slice(queryStart + 1)
  if (!pathPart.startsWith('/') || pathPart.includes('%') || pathPart.includes('.')) return null

  const segments = pathPart.slice(1).split('/')
  const [first, menuId, itemId] = segments
  if (segments.length > 3 || first !== tab) return null
  if (menuId !== undefined && !pageMenuIds(catalog, tab).has(menuId)) return null
  if (itemId !== undefined && !ITEM_ID.test(itemId)) return null

  // 같은 키가 여러 번이면 첫 값만 본다(URLSearchParams.get과 같은 규칙). 디코드하지 않으므로 인코딩한 키는 모르는 키다.
  let period: NavPeriod | null = null
  for (const part of query.split('&')) {
    const eq = part.indexOf('=')
    if (eq === -1 || part.slice(0, eq) !== 'period') continue
    const value = part.slice(eq + 1)
    if (isNavPeriod(value)) period = value
    break
  }

  return `/${segments.join('/')}${period ? `?period=${period}` : ''}`
}
