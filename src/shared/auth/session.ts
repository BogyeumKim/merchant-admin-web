import { postToApp, type AppPlatform } from '@/shared/bridge'

import { setAuthStatus } from './auth-status-store'
import { decodeUserType, type UserType } from './user-type'

/**
 * 액세스 토큰은 이 모듈의 클로저 변수에만 있다.
 * localStorage/sessionStorage/쿠키/window/URL/zustand/로그 어디에도 두지 않는다(새로고침하면 앱이 다시 보내준다).
 */
let token: string | null = null
/** 마지막으로 받은 세션 세대. 401 보고와 늦게 온 메시지를 구분하는 데 쓴다. */
let generation = -1
let appInfo: { version: string; platform: AppPlatform } | null = null

type Waiter = { resolve: (token: string) => void; reject: (reason: Error) => void }
const waiters = new Set<Waiter>()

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
  token = next.token
  generation = next.gen
  appInfo = next.appVersion && next.appPlatform ? { version: next.appVersion, platform: next.appPlatform } : null
  for (const waiter of waiters) waiter.resolve(next.token)
  waiters.clear()
  setAuthStatus('ready')
}

function endSession(): void {
  token = null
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

/** 토큰이 올 때까지 기다린다. `signal`이 중단되면(쿼리 취소) 대기를 끝낸다. */
export function getToken(signal?: AbortSignal): Promise<string> {
  if (token !== null) return Promise.resolve(token)
  return new Promise((resolve, reject) => {
    const waiter: Waiter = { resolve, reject }
    waiters.add(waiter)
    signal?.addEventListener(
      'abort',
      () => {
        waiters.delete(waiter)
        reject(signal.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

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
