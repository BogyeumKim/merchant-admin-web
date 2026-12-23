import { expect, it } from 'vitest'

import { anySignal } from './any-signal'

it('하나가 중단되면 그 이유로 중단되고, 이미 중단된 신호가 있으면 바로 중단된 상태다', () => {
  const query = new AbortController()
  const timeout = new AbortController()
  const signal = anySignal([query.signal, timeout.signal])
  expect(signal.aborted).toBe(false)

  timeout.abort('시간 초과')
  query.abort('화면 이동')
  expect(signal.reason).toBe('시간 초과')

  expect(anySignal([new AbortController().signal, query.signal]).reason).toBe('화면 이동')
})
