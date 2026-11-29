import { postToApp } from '@/shared/bridge'

/** 같은 코드는 10초에 한 번만 보낸다(오류 폭주로 브리지를 막지 않게). */
const REPORT_INTERVAL_MS = 10_000
const lastReportedAt = new Map<string, number>()

/** 오류를 앱에 알린다. 코드만 보낸다: 메시지·스택·URL 쿼리·토큰은 개인정보가 섞일 수 있어 싣지 않는다. */
export function reportError(code: 'RENDER_ERROR' | 'UNHANDLED_ERROR' | 'UNHANDLED_REJECTION'): void {
  const now = Date.now()
  if (now - (lastReportedAt.get(code) ?? 0) < REPORT_INTERVAL_MS) return
  lastReportedAt.set(code, now)
  postToApp('error.report', { code })
}
