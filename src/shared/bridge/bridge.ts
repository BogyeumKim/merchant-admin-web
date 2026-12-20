import {
  BRIDGE_VERSION,
  INBOUND_MESSAGE_MAX_LENGTH,
  inboundMessageSchema,
  type InboundMessage,
  type OutboundMessage,
  type OutboundPayload,
  type OutboundType,
} from './messages'

type Listener = (message: InboundMessage) => void

/** 메시지를 보낼 곳. 앱 안이면 `ReactNativeWebView`, 개발 브라우저면 mock, 그 외는 없음. */
export type Transport = { post: (raw: string) => void }

const listeners = new Set<Listener>()
let transport: Transport | null = null
export type BridgeMode = 'app' | 'dev-mock' | 'none'
let startedMode: BridgeMode | null = null

/** 앱(react-native-webview) 안에서 열렸는가. 주입 객체는 문서 시작 전에 생긴다. */
export const isInApp = (): boolean => typeof window.ReactNativeWebView?.postMessage === 'function'

/**
 * 받은 문자열을 검증해 구독자에게 넘긴다. 형식이 틀리거나 모르는 메시지는 조용히 버린다(내용은 로그에 남기지 않는다).
 * 너무 긴 문자열은 파싱하지 않고 버린다(`INBOUND_MESSAGE_MAX_LENGTH`).
 */
function receiveRaw(raw: unknown): void {
  if (typeof raw !== 'string' || raw.length > INBOUND_MESSAGE_MAX_LENGTH) return
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return
  }
  const parsed = inboundMessageSchema.safeParse(json)
  if (!parsed.success) {
    if (import.meta.env.DEV)
      console.warn(
        '[bridge] 버린 메시지',
        parsed.error.issues.map((i) => i.path.join('.')),
      )
    return
  }
  for (const listener of listeners) listener(parsed.data)
}

const onMessageEvent = (event: Event) => {
  if (!(event instanceof MessageEvent)) return
  // 다른 창(iframe 등)이 보낸 메시지는 받지 않는다. RN WebView 주입 메시지는 source가 null이고 origin이 ''(네이티브가
  // 만든 이벤트) 또는 이 페이지 출처(페이지 안에서 부른 postMessage)다. source만 보면 보낸 직후 지운 iframe도 null이
  // 되므로 origin까지 함께 본다(다른 출처 창은 origin이 그 출처라 걸러진다).
  if (event.source !== null && event.source !== window) return
  if (event.origin !== '' && event.origin !== window.location.origin) return
  receiveRaw(event.data)
}

/** 앱 → 웹 메시지 구독. 반환 함수로 해제한다. */
export function onAppMessage(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** 웹 → 앱 메시지 전송. 앱 밖(운영)에서는 아무것도 하지 않는다. */
export function postToApp<T extends OutboundType>(type: T, payload: OutboundPayload<T>, id?: string): void {
  if (!transport) return
  const message: OutboundMessage<T> = { type, version: BRIDGE_VERSION, payload, ...(id ? { id } : {}) }
  transport.post(JSON.stringify(message))
}

/**
 * 브리지를 한 번만 시작한다: 수신 리스너를 단 뒤 `bridge.ready`, `auth.request`를 보낸다.
 * iOS는 `window`, Android는 `document`로 메시지 이벤트가 오므로 둘 다 듣는다.
 * 구독(`onAppMessage`)은 이 함수보다 먼저 등록해야 첫 `auth.token`을 놓치지 않는다.
 */
export async function startBridge(): Promise<BridgeMode> {
  if (startedMode) return startedMode

  let mode: BridgeMode = 'none'
  if (isInApp()) {
    transport = { post: (raw) => window.ReactNativeWebView?.postMessage(raw) }
    window.addEventListener('message', onMessageEvent)
    document.addEventListener('message', onMessageEvent)
    mode = 'app'
  } else if (import.meta.env.DEV) {
    // 운영 빌드에서는 이 분기가 통째로 제거된다(dev-token이 번들에 남지 않는다).
    const { createDevMockTransport } = await import('./dev-mock')
    transport = createDevMockTransport(receiveRaw)
    mode = 'dev-mock'
  }

  startedMode = mode
  postToApp('bridge.ready', { webVersion: __WEB_VERSION__ })
  postToApp('auth.request', {})
  return mode
}
