/**
 * 웹은 `/web/` 아래에서 서빙된다(Vite `base`, 같은 도메인의 `/api`와 경로로 나눈다).
 * 앱 ↔ 웹 메시지·라우터 경로·`resolveNavPath`는 접두 없는 **라우트 경로**("/menu/faq")만 쓰고,
 * 문서 주소(`window.location.pathname`, "/web/menu/faq")와는 여기 한 곳에서만 바꾼다.
 * 화면마다 문자열을 잘라 붙이지 않는다.
 */

/** 끝 `/`를 뺀 접두. base가 `/`면 빈 문자열(접두 없음). */
const trimBase = (base: string) => base.replace(/\/+$/, '')

/** 라우터 `basename`(예: "/web"). 접두가 없으면 빈 문자열이 아니라 "/"를 준다(react-router 기본값과 같음). */
export const routerBasename = (base: string = import.meta.env.BASE_URL): string => trimBase(base) || '/'

/**
 * 문서 경로 → 라우트 경로. "/web" → "/", "/web/menu" → "/menu".
 * 접두 밖 경로("/api/x", "/webx")는 이 앱의 화면이 아니므로 `null`(호출한 쪽은 아무 탭도 아닌 것으로 다룬다).
 */
export function toAppPath(documentPath: string, base: string = import.meta.env.BASE_URL): string | null {
  const prefix = trimBase(base)
  if (prefix === '') return documentPath.startsWith('/') ? documentPath : null
  if (documentPath === prefix) return '/'
  return documentPath.startsWith(`${prefix}/`) ? documentPath.slice(prefix.length) : null
}

/** 라우트 경로(쿼리·hash 포함 가능) → 문서 주소. "/menu?x=1" → "/web/menu?x=1". `history.replaceState`/`pushState`에 넣을 때 쓴다. */
export const toDocumentPath = (appPath: string, base: string = import.meta.env.BASE_URL): string =>
  `${trimBase(base)}${appPath}`

/** 지금 라우트 경로(접두 밖이면 `null`). 라우터 밖(부트스트랩·첫 주소 처리)에서 `window.location.pathname` 대신 쓴다. */
export const currentAppPathname = (): string | null => toAppPath(window.location.pathname)
