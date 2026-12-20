import { postToApp } from '@/shared/bridge'

/** 같은 오류(코드, API면 상태·코드까지)는 10초에 한 번만 보낸다(오류 폭주로 브리지를 막지 않게). */
const REPORT_INTERVAL_MS = 10_000
const lastReportedAt = new Map<string, number>()

type ReportCode = 'RENDER_ERROR' | 'UNHANDLED_ERROR' | 'UNHANDLED_REJECTION' | 'CHUNK_LOAD_ERROR'

function send(key: string, payload: { code: string; apiStatus?: number; apiCode?: string }): void {
  const now = Date.now()
  if (now - (lastReportedAt.get(key) ?? 0) < REPORT_INTERVAL_MS) return
  lastReportedAt.set(key, now)
  // 앱이 Sentry로 넘긴다. 어느 배포에서 난 오류인지 알 수 있게 웹 버전을 붙인다.
  postToApp('error.report', { ...payload, webVersion: __WEB_VERSION__ })
}

/** 오류를 앱에 알린다. 코드만 보낸다: 메시지·스택·URL·경로·토큰은 개인정보가 섞일 수 있어 싣지 않는다. */
export function reportError(code: ReportCode): void {
  send(code, { code })
}

/** 서버 쪽 잘못으로 보이는 API 실패(5xx·응답 계약 위반)를 알린다. 경로는 싣지 않는다. */
export function reportApiError(apiStatus: number, apiCode: string): void {
  send(`API_ERROR:${apiStatus}:${apiCode}`, { code: 'API_ERROR', apiStatus, apiCode })
}

/**
 * 배포 뒤 옛 화면 파일(해시 이름)을 못 받은 오류인지. 브라우저마다 동적 import 실패 문구가 달라 알려진 문구로 가린다
 * (Chrome·Android WebView, Safari·iOS WebView, Firefox, Vite CSS 미리 받기).
 */
const CHUNK_LOAD_MESSAGE =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i

export const isChunkLoadError = (error: unknown): boolean =>
  error instanceof Error && CHUNK_LOAD_MESSAGE.test(error.message)
