// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { useKeyboardInset } from './use-keyboard-inset'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

function setup() {
  const viewport = Object.assign(new EventTarget(), { height: window.innerHeight, offsetTop: 0, scale: 1 })
  vi.stubGlobal('visualViewport', viewport)
  const input = document.body.appendChild(document.createElement('input'))
  const { result } = renderHook(() => useKeyboardInset())
  const resize = (height: number) =>
    act(() => {
      viewport.height = height
      viewport.dispatchEvent(new Event('resize'))
    })
  return { input, result, resize }
}

it('포커스가 먼저 빠져도 보이는 영역이 되돌아올 때까지 열린 것으로 본다', () => {
  const { input, result, resize } = setup()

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

it('키보드가 뜬 채 폭이 바뀌면 값은 두고 키보드를 닫는다', () => {
  const { input, result, resize } = setup()
  input.value = '100000'
  act(() => input.focus())
  resize(window.innerHeight - 300)
  expect(result.current.keyboardOpen).toBe(true)

  const width = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(951)
  act(() => {
    window.dispatchEvent(new Event('resize'))
  })
  expect(document.activeElement).toBe(document.body)
  expect(input.value).toBe('100000')
  expect(result.current.keyboardOpen).toBe(false)
  width.mockRestore()
})
