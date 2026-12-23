// @vitest-environment jsdom
import { useLayoutEffect } from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { KeepNewScreenAtTop } from './keep-new-screen-at-top'

const setY = (y: number) => vi.stubGlobal('scrollY', y)
const setHeight = (value: number) =>
  Object.defineProperty(document.documentElement, 'scrollHeight', { value, configurable: true })

/** 화면과 라우터: 같은 커밋에서 화면 높이가 정해지고 라우터가 위치를 옮긴다. */
function Screen({ y, height }: { y: number; height: number }) {
  useLayoutEffect(() => {
    setHeight(height)
    setY(y)
  }, [y, height])
  return null
}
const view = (key: string, y: number, height: number) => (
  <>
    <Screen y={y} height={height} />
    <KeepNewScreenAtTop screenKey={key} locationKey={key} />
  </>
)
/** 881까지 내린 화면에서 새 화면(처음 높이 598)으로 옮긴다. */
function open(y = 0) {
  const { rerender } = render(view('a', 881, 1479))
  rerender(view('b', y, 598))
  return rerender
}
/** iOS나 사용자가 옮긴 스크롤. */
function scroll(y: number, height: number) {
  setHeight(height)
  setY(y)
  window.dispatchEvent(new Event('scroll'))
  return window.scrollY
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('innerHeight', 598)
  vi.stubGlobal('scrollTo', (_x: number, y: number) => setY(y))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document.documentElement, 'scrollHeight')
})

it('기기 기록(실패): 새 화면의 끝으로 잘려 돌아온 위치를 되돌린다', () => {
  open()
  expect(scroll(0, 598)).toBe(0)
  expect(scroll(0, 1126)).toBe(0)
  expect(scroll(528, 1126)).toBe(0)
  // 이벤트 전에 화면이 더 길어져도 앞의 끝을 기억한다
  expect(scroll(528, 2344)).toBe(0)
})

it('기기 기록(성공): 이전 위치 그대로 돌아온 것도 되돌린다', () => {
  open()
  expect(scroll(881, 598)).toBe(0)
  expect(scroll(0, 1126)).toBe(0)
})

it('다른 위치로 옮긴 스크롤과 뒤로가기로 되돌린 위치는 그대로 둔다', () => {
  const rerender = open()
  expect(scroll(300, 2344)).toBe(300)
  // 뒤로가기: 라우터가 저장한 위치(881)로 옮긴다
  rerender(view('a', 881, 1479))
  expect(scroll(881, 1479)).toBe(881)
})

it.each(['pointerdown', 'wheel', 'keydown'])('사용자가 조작하면(%s) 끝난다', (type) => {
  open()
  window.dispatchEvent(new Event(type))
  expect(scroll(528, 1126)).toBe(528)
})

it('입력 이벤트 없는 스크롤(VoiceOver)도 0.5초 뒤에는 막지 않는다', () => {
  open()
  vi.advanceTimersByTime(500)
  expect(scroll(528, 1126)).toBe(528)
})
