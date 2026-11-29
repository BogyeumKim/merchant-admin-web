import { postToApp } from '@/shared/bridge'

/** 앱의 유휴 타이머(서버 15분 유휴 만료와 맞춤)를 웹 사용으로 연장한다. 1분에 한 번만 보낸다. */
const ACTIVITY_INTERVAL_MS = 60_000

let lastSentAt = 0
let trailingTimer: ReturnType<typeof setTimeout> | null = null

const send = () => {
  lastSentAt = Date.now()
  postToApp('session.activity', { at: lastSentAt })
}

/** API 호출이 성공할 때마다 부른다. 첫 호출은 바로, 이후는 구간 끝에 한 번 더(마지막 활동을 놓치지 않게). */
export function markSessionActivity(): void {
  const elapsed = Date.now() - lastSentAt
  if (elapsed >= ACTIVITY_INTERVAL_MS) {
    send()
    return
  }
  if (trailingTimer) return
  trailingTimer = setTimeout(() => {
    trailingTimer = null
    send()
  }, ACTIVITY_INTERVAL_MS - elapsed)
}

/** 세션이 끝나면 예약된 보고를 버린다(끝난 세션을 연장하지 않게). */
export function cancelSessionActivity(): void {
  if (trailingTimer) clearTimeout(trailingTimer)
  trailingTimer = null
  lastSentAt = 0
}
