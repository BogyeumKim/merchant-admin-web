import { postToApp, type AppPlatform } from '@/shared/bridge'

import { setAuthStatus, useAuthStatus } from './auth-status-store'
import { decodeUserType, type UserType } from './user-type'

/**
 * 액세스 토큰은 이 모듈의 클로저 변수에만 있다.
 * localStorage/sessionStorage/쿠키/window/URL/zustand/로그 어디에도 두지 않는다(새로고침하면 앱이 다시 보내준다).
 */
let token: string | null = null
/** 마지막으로 받은 세션 세대. 401 보고와 늦게 온 메시지를 구분하는 데 쓴다. */
let generation = -1
/** 앱이 `auth.token`에 실어 준 앱 버전·플랫폼. 개인정보는 아니지만 로그에 싣지 않는다(헤더·앱 정보 화면 전용). */
export type AppInfo = { version: string; platform: AppPlatform }
let appInfo: AppInfo | null = null

type Waiter = { resolve: (token: string) => void; reject: (reason: Error) => void }
const waiters = new Set<Waiter>()
/**
 * 세션이 끝났는지(`auth.cleared`, 401). 끝난 뒤의 `getToken`은 기다리지 않고 바로 실패한다:
 * 기다리게 두면 다음 계정의 토큰이 오는 순간 이전 계정 화면에서 시작한 요청(신호 없는 뮤테이션 등)이 실행된다.
 * 처음 토큰을 받기 전은 끝난 것이 아니라 기다린다.
 */
let ended = false

type SessionEndListener = () => void
const sessionEndListeners = new Set<SessionEndListener>()

/** 세션이 끝날 때(`auth.cleared`, 401) 부른다. QueryClient 정리를 여기 연결한다(shared가 app을 import하지 않도록). */
export function onSessionEnd(listener: SessionEndListener): () => void {
  sessionEndListeners.add(listener)
  return () => sessionEndListeners.delete(listener)
}

export function adoptToken(next: {
  token: string
  gen: number
  appVersion: string | null
  appPlatform: AppPlatform | null
}): void {
  // 늦게 도착한 이전 세대 토큰이 새 세션을 덮지 않게 한다.
  if (next.gen < generation) return
  // 세션이 끝난 뒤(로그아웃·401)에는 같은 세대 토큰도 받지 않는다: 앱은 로그아웃을 포함해 토큰이 바뀔 때마다 세대를 올리고
  // 같은 세대로 다른 토큰을 보내지 않으므로, 같은 세대는 끝난 세션의 토큰이 늦게 온 것이다(받으면 끝난 세션이 되살아난다).
  if (ended && next.gen <= generation) return
  token = next.token
  generation = next.gen
  ended = false
  appInfo = next.appVersion && next.appPlatform ? { version: next.appVersion, platform: next.appPlatform } : null
  for (const waiter of waiters) waiter.resolve(next.token)
  waiters.clear()
  setAuthStatus('ready')
}

function endSession(): void {
  token = null
  ended = true
  const error = new Error('SESSION_ENDED')
  for (const waiter of waiters) waiter.reject(error)
  waiters.clear()
  setAuthStatus('ended')
  for (const listener of sessionEndListeners) listener()
}

/** 앱이 로그아웃했다(`auth.cleared`). */
export function clearSession(): void {
  endSession()
}

/**
 * 서버가 이 세대의 토큰을 거부했다(401). 재시도하지 않고 앱에 알린다. 같은 세대에 한 번만 보낸다.
 * 이미 새 세대 토큰을 받았으면 늦게 온 401이므로 무시한다.
 */
export function reportUnauthorized(code: string, gen: number): void {
  if (gen !== generation || token === null) return
  endSession()
  postToApp('auth.unauthorized', { code, gen })
}

/** 토큰이 올 때까지 기다린다. `signal`이 중단되거나(쿼리 취소) 세션이 끝나면 실패한다. */
export function getToken(signal?: AbortSignal): Promise<string> {
  if (token !== null) return Promise.resolve(token)
  if (ended) return Promise.reject(new Error('SESSION_ENDED'))
  if (signal?.aborted) return Promise.reject(abortReason(signal))
  return new Promise((resolve, reject) => {
    // 토큰이 오거나 세션이 끝나 먼저 끝나면 abort 리스너를 뗀다: 오래 사는 신호(화면 수명 동안의 신호 등)에 쌓이지 않게.
    const onAbort = () => {
      waiters.delete(waiter)
      reject(abortReason(signal))
    }
    const waiter: Waiter = {
      resolve: (value) => {
        signal?.removeEventListener('abort', onAbort)
        resolve(value)
      },
      reject: (reason) => {
        signal?.removeEventListener('abort', onAbort)
        reject(reason)
      },
    }
    waiters.add(waiter)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

const abortReason = (signal: AbortSignal | undefined): Error =>
  signal?.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError')

export const getGeneration = (): number => generation

/**
 * 계정 유형(액세스 토큰 클레임, 화면 분기용). 값을 따로 캐시하지 않고 지금 토큰에서 그때그때 꺼낸다:
 * 토큰이 교체(rotated)되면 자연히 새 토큰 기준이 된다. 토큰 전·세션 종료 후·읽을 수 없으면 `null`.
 */
export const getUserType = (): UserType | null => (token === null ? null : decodeUserType(token))

/** 서버 버전 차단 헤더. 앱이 준 값이 없으면 둘 다 생략한다(한쪽만 보내면 400). */
export function getAppVersionHeaders(): Record<string, string> {
  if (!appInfo) return {}
  return { 'X-App-Version': appInfo.version, 'X-App-Platform': appInfo.platform }
}

/**
 * 화면용 앱 정보. 값은 `auth.token`이 올 때만 바뀌므로 인증 상태가 바뀔 때 다시 읽으면 된다
 * (첫 토큰보다 화면이 먼저 그려져도 토큰이 오면 다시 그린다).
 */
export function useAppInfo(): AppInfo | null {
  useAuthStatus()
  return appInfo
}
