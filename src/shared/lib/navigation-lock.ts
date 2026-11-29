/** 연타로 같은 화면이 두 번 쌓이거나 메시지가 두 번 가지 않게 하는 전역 잠금(앱의 `navigateOnce`와 같은 600ms). */
const LOCK_MS = 600
let lockedUntil = 0

export function tryAcquireNavigation(): boolean {
  const now = Date.now()
  if (now < lockedUntil) return false
  lockedUntil = now + LOCK_MS
  return true
}
