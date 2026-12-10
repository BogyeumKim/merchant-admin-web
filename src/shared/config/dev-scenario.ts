import type { UserType } from '@/shared/auth'

/**
 * 개발용 계정 시나리오. 더미 범위 데이터(가맹점 수·탐색 단계·결제 유형·사용 플래그)를 바꿔
 * 메뉴 상태(사용/미사용/이용 정지/이용 불가)를 브라우저에서 바로 확인한다(README "개발" 절).
 * 시나리오 내용 표는 `entities/merchant/api/merchant-dummy.ts`에 있다. 화면은 계정 종류를 보지 않고 범위 데이터만 본다.
 * - 개발 서버에서만 `?devScenario=terminal`처럼 고른다. 시작할 때 한 번 읽고 주소에서 지운다(`initial-prefs.ts`와 같은 방식).
 * - 저장소에 남기지 않는다. 대신 개발 서버에서만 지금 기록 항목의 history.state(`STATE_KEY`)에 시나리오를 덧붙여 둔다:
 *   history.state는 같은 탭 새로고침에 남으므로 vite 새로고침 뒤에도 같은 시나리오로 열린다(`keepDevScenarioAcrossReload`).
 *   탭을 새로 열거나 쿼리 없이 주소를 다시 입력하면 기본값 group이다. 시나리오 이름만 담는다(개인정보·토큰 없음).
 * - 운영 빌드에서는 `adoptDevScenarioFromUrl`의 본문이 통째로 빠지고 쿼리를 무시한다. 더미 API는 늘 기본값을 쓴다.
 */
export const DEV_SCENARIOS = [
  'terminal',
  'kiosk',
  'keyin',
  'online',
  'easy',
  'unused',
  'suspended',
  'group',
  'dealer',
  'branch',
  'agency',
] as const
export type DevScenario = (typeof DEV_SCENARIOS)[number]

export const DEFAULT_DEV_SCENARIO: DevScenario = 'group'

/**
 * 시나리오별 계정 유형(서버 USR_TYPE). dev-mock이 가짜 토큰의 userType 클레임에 넣는다(화면 분기에는 쓰지 않는다).
 * 1 MID, 2 GID, 3 L3_VID(딜러), 4 L2_VID(대리점), 5 L1_VID(총판).
 */
export const DEV_SCENARIO_USER_TYPE: Record<DevScenario, UserType> = {
  terminal: 1,
  kiosk: 1,
  keyin: 1,
  online: 1,
  easy: 1,
  unused: 1,
  suspended: 1,
  group: 2,
  dealer: 3,
  branch: 4,
  agency: 5,
}

const PARAM = 'devScenario'
/** history.state에 덧붙이는 키. React Router가 쓰는 키(`usr`·`key`·`idx`)와 겹치지 않게 한다. */
const STATE_KEY = '__devScenario'

let current: DevScenario = DEFAULT_DEV_SCENARIO

export const getDevScenario = (): DevScenario => current

const isScenario = (value: string): value is DevScenario => DEV_SCENARIOS.some((scenario) => scenario === value)

/**
 * 라우터를 만들기 전에 한 번 부른다(`main.tsx`). 개발 서버에서만 동작한다.
 * 다른 쿼리는 원문 그대로 두고 `devScenario`만 지운다. 모르는 값이면 기본값을 유지한다.
 * 경로는 문서 주소(`/web/...`) 그대로 되쓴다(라우트 경로로 읽지 않으므로 접두를 뗐다 붙이지 않는다).
 */
export function adoptDevScenarioFromUrl(): void {
  if (!import.meta.env.DEV) return
  const { pathname, search, hash } = window.location
  const kept: string[] = []
  let found = false
  for (const part of search.replace(/^\?/, '').split('&')) {
    if (part === '') continue
    const eq = part.indexOf('=')
    const key = eq === -1 ? part : part.slice(0, eq)
    if (key !== PARAM) {
      kept.push(part)
      continue
    }
    found = true
    const value = eq === -1 ? '' : part.slice(eq + 1)
    if (isScenario(value)) current = value
  }
  if (!found) {
    // 새로고침: 주소에서는 이미 지웠으므로 기록 항목에 덧붙여 둔 값을 읽는다.
    const saved = savedScenario()
    if (saved) current = saved
    return
  }
  console.debug('[dev] 계정 시나리오', current)
  window.history.replaceState(
    window.history.state,
    '',
    `${pathname}${kept.length > 0 ? `?${kept.join('&')}` : ''}${hash}`,
  )
}

function savedScenario(): DevScenario | null {
  const state: unknown = window.history.state
  if (typeof state !== 'object' || state === null || !(STATE_KEY in state)) return null
  const value: unknown = (state as Record<string, unknown>)[STATE_KEY]
  return typeof value === 'string' && isScenario(value) ? value : null
}

/**
 * 개발 서버에서만: 지금 시나리오를 지금 기록 항목의 history.state에 덧붙인다. 라우터는 이동할 때마다 새 state(`{ usr, key, idx }`)를
 * 쓰고 첫 경로 처리(`adoptInitialPathFromUrl`)도 state를 새로 쓰므로, 라우터를 만든 뒤 한 번 + 라우터가 바뀔 때마다 다시 덧붙인다.
 * 기존 state의 키는 그대로 두고 URL도 바꾸지 않는다(replaceState는 라우터에 이벤트를 보내지 않는다). 기본값이면 덧붙이지 않는다.
 * 운영 빌드에서는 본문이 통째로 빠진다.
 */
export function keepDevScenarioAcrossReload(router: { subscribe: (listener: () => void) => unknown }): void {
  if (!import.meta.env.DEV) return
  const stamp = () => {
    if (current === DEFAULT_DEV_SCENARIO || savedScenario() === current) return
    const state: unknown = window.history.state
    const base = typeof state === 'object' && state !== null ? state : {}
    window.history.replaceState({ ...base, [STATE_KEY]: current }, '')
  }
  stamp()
  router.subscribe(stamp)
}
