import { z } from 'zod'

import { LOCALES } from '@/shared/bridge'
import { takeQueryParams } from '@/shared/lib/query'

import { updatePrefs } from './prefs-store'

/**
 * 앱이 WebView를 열 때 붙이는 초기 표시값(`?theme=dark&lang=en`).
 * 브리지 메시지가 아니라 첫 화면용 힌트다: 첫 `auth.token`·`prefs`가 오면 그 값이 우선한다.
 * 허용 목록 밖의 값은 무시한다(주소는 누구나 바꿀 수 있다).
 */
const THEME_PARAM = 'theme'
const LANG_PARAM = 'lang'

const themeSchema = z.enum(['light', 'dark'])
const langSchema = z.enum(LOCALES)

export type InitialPrefs = {
  colorScheme?: z.infer<typeof themeSchema>
  locale?: z.infer<typeof langSchema>
}

/**
 * `location.search`에서 초기값을 읽고, theme·lang을 뺀 나머지 쿼리를 원문 그대로 돌려준다(`takeQueryParams`).
 * 같은 키가 여러 번 오면 첫 값만 본다. 허용 목록 밖 값은 무시하지만 키는 지운다(`found`).
 */
export function parseInitialPrefs(search: string): { prefs: InitialPrefs; rest: string; found: boolean } {
  const { values, rest, found } = takeQueryParams(search, [THEME_PARAM, LANG_PARAM])
  const theme = themeSchema.safeParse(values[THEME_PARAM])
  const lang = langSchema.safeParse(values[LANG_PARAM])
  const prefs: InitialPrefs = {
    ...(theme.success && { colorScheme: theme.data }),
    ...(lang.success && { locale: lang.data }),
  }
  return { prefs, rest, found }
}

/**
 * React 렌더와 라우터 생성보다 먼저 한 번 부른다(`main.tsx`).
 * 초기값을 prefs에 넣고, 주소에서 theme·lang만 지운다(경로·다른 쿼리·hash·history.state는 그대로).
 * 지우는 이유: 새로고침·공유 시 앱이 나중에 바꾼 설정을 옛 쿼리가 덮지 않게 한다.
 * 경로는 라우트 경로로 읽지 않고 문서 주소(`/web/...`) 그대로 되쓴다: 접두가 그대로 남는다.
 */
export function adoptInitialPrefsFromUrl(): void {
  const { pathname, search, hash } = window.location
  const { prefs, rest, found } = parseInitialPrefs(search)
  if (!found) return

  updatePrefs(prefs)
  window.history.replaceState(window.history.state, '', `${pathname}${rest}${hash}`)
}
