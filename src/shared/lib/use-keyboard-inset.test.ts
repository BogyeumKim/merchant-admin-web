// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { useKeyboardInset } from './use-keyboard-inset'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('포커스가 먼저 빠져도 보이는 영역이 되돌아올 때까지 열린 것으로 본다', () => {
  const viewport = Object.assign(new EventTarget(), { height: window.innerHeight, offsetTop: 0, scale: 1 })
  vi.stubGlobal('visualViewport', viewport)
  const input = document.body.appendChild(document.createElement('input'))
  const { result } = renderHook(() => useKeyboardInset())
  const resize = (height: number) =>
    act(() => {
      viewport.height = height
      viewport.dispatchEvent(new Event('resize'))
    })

  // 입력칸에 포커스가 없으면 줄어도 키보드가 아니다
  resize(window.innerHeight - 300)
  expect(result.current.keyboardOpen).toBe(false)

  act(() => input.focus())
  expect(result.current).toMatchObject({ keyboardOpen: true, lift: 300 })

  act(() => input.blur())
  expect(result.current).toMatchObject({ keyboardOpen: true, lift: 300 })

  resize(window.innerHeight)
  expect(result.current.keyboardOpen).toBe(false)
})
