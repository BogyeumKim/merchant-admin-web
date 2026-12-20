// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { onAppMessage, startBridge } from './bridge'
import { INBOUND_MESSAGE_MAX_LENGTH, type InboundMessage } from './messages'

/** 웹이 앱에 보낸 메시지 문자열(주입 객체 `postMessage`로 나간 것). */
const sentToApp: string[] = []

beforeAll(async () => {
  // 앱(react-native-webview) 안처럼 주입 객체를 둔다: 브리지가 앱 모드로 시작해 message 이벤트를 듣는다.
  window.ReactNativeWebView = { postMessage: (raw) => sentToApp.push(raw) }
  await startBridge()
})

const unsubscribers: (() => void)[] = []
afterEach(() => {
  for (const unsubscribe of unsubscribers.splice(0)) unsubscribe()
})

function listen() {
  const listener = vi.fn<(message: InboundMessage) => void>()
  unsubscribers.push(onAppMessage(listener))
  return listener
}

const validMessage = { type: 'nav.back', version: 1, id: 'req-1', payload: {} }

function dispatch(
  data: unknown,
  {
    origin = '',
    source = null,
    target = window,
  }: { origin?: string; source?: Window | null; target?: EventTarget } = {},
) {
  target.dispatchEvent(new MessageEvent('message', { data, origin, source }))
}

describe('startBridge', () => {
  it('앱 모드로 시작하며 bridge.ready·auth.request를 보낸다', async () => {
    await expect(startBridge()).resolves.toBe('app')
    const sent = sentToApp.map((raw) => (JSON.parse(raw) as { type: string }).type)
    expect(sent).toEqual(['bridge.ready', 'auth.request'])
  })
})

describe('앱 → 웹 메시지 받기', () => {
  it('네이티브가 보낸 메시지(origin "", source null)를 검증해 넘긴다', () => {
    const listener = listen()
    dispatch(JSON.stringify(validMessage))
    expect(listener).toHaveBeenCalledWith(validMessage)
  })

  it('Android처럼 document로 온 메시지도 받는다', () => {
    const listener = listen()
    dispatch(JSON.stringify(validMessage), { target: document })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('이 페이지가 자기 창에 보낸 메시지(같은 출처, source = window)를 받는다', () => {
    const listener = listen()
    dispatch(JSON.stringify(validMessage), { origin: window.location.origin, source: window })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('다른 출처가 보낸 메시지는 버린다', () => {
    const listener = listen()
    dispatch(JSON.stringify(validMessage), { origin: 'https://evil.example' })
    expect(listener).not.toHaveBeenCalled()
  })

  it('다른 창(iframe)이 보낸 메시지는 버린다', () => {
    const listener = listen()
    const frame = document.createElement('iframe')
    document.body.append(frame)
    const other = frame.contentWindow
    expect(other).not.toBeNull()
    dispatch(JSON.stringify(validMessage), { origin: window.location.origin, source: other })
    frame.remove()
    expect(listener).not.toHaveBeenCalled()
  })

  it.each([
    ['문자열이 아님', validMessage],
    ['JSON이 아님', '{not json'],
    ['모르는 type', JSON.stringify({ ...validMessage, type: 'unknown' })],
    ['다른 version', JSON.stringify({ ...validMessage, version: 2 })],
    ['payload 모양이 틀림', JSON.stringify({ type: 'nav.open', version: 1, payload: { path: 1 } })],
    ['토큰이 너무 김', JSON.stringify({ type: 'auth.token', version: 1, payload: { token: 'a'.repeat(4097) } })],
  ])('형식이 틀린 메시지는 버린다: %s', (_name, data) => {
    const listener = listen()
    dispatch(data)
    expect(listener).not.toHaveBeenCalled()
  })

  it('상한보다 긴 문자열은 올바른 JSON이어도 파싱하지 않고 버린다', () => {
    const listener = listen()
    const raw = JSON.stringify(validMessage)
    // JSON 뒤 공백은 JSON.parse가 받아들이므로, 길이만 넘친 올바른 메시지다.
    dispatch(raw.padEnd(INBOUND_MESSAGE_MAX_LENGTH + 1, ' '))
    expect(listener).not.toHaveBeenCalled()

    dispatch(raw.padEnd(INBOUND_MESSAGE_MAX_LENGTH, ' '))
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('가장 긴 정상 auth.token(토큰 4096자)은 상한 안에 들어간다', () => {
    const listener = listen()
    const message = {
      type: 'auth.token',
      version: 1,
      id: 'x'.repeat(64),
      payload: {
        token: 'a'.repeat(4096),
        gen: Number.MAX_SAFE_INTEGER,
        reason: 'rotated',
        locale: 'ko',
        appVersion: '123.456.789',
        appPlatform: 'ANDROID',
      },
    }
    const raw = JSON.stringify(message)
    expect(raw.length).toBeLessThan(INBOUND_MESSAGE_MAX_LENGTH / 2)
    dispatch(raw)
    expect(listener).toHaveBeenCalledWith(message)
  })
})
