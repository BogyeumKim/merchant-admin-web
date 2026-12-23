// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { RemoveScrollBar } from './remove-scroll-bar'

const root = document.documentElement
const setHeight = (value: number) => Object.defineProperty(root, 'scrollHeight', { value, configurable: true })
const move = (y: number) => {
  vi.stubGlobal('scrollY', y)
  window.dispatchEvent(new Event('scroll'))
}
/** 브라우저처럼 닿을 수 있는 곳까지만 옮긴다. */
const scrollTo = vi.fn((_x: number, y: number) =>
  vi.stubGlobal('scrollY', Math.max(0, Math.min(y, root.scrollHeight - window.innerHeight))),
)

beforeEach(() => {
  scrollTo.mockClear()
  vi.stubGlobal('scrollTo', scrollTo)
  vi.stubGlobal('innerHeight', 598)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(root, 'scrollHeight')
})

it('잠긴 동안 문서가 움직이면 되돌리고, 풀리면 그대로 둔다', () => {
  setHeight(2000)
  vi.stubGlobal('scrollY', 627)
  const { unmount } = render(<RemoveScrollBar />)
  move(813)
  expect(window.scrollY).toBe(627)

  unmount()
  move(100)
  expect(window.scrollY).toBe(100)
  expect(scrollTo).toHaveBeenCalledTimes(1)
})

it('기기 기록: 키보드가 닫혀 문서가 짧아지면 닿을 수 없는 위치로 되풀이해 부르지 않는다', () => {
  setHeight(1221)
  vi.stubGlobal('scrollY', 518)
  render(<RemoveScrollBar />)

  setHeight(905)
  for (const y of [307, 307, 306.6, 307.4, 307]) move(y)
  expect(scrollTo).not.toHaveBeenCalled()

  // 짧아진 뒤에도 문서가 움직이면 닿을 수 있는 끝으로 되돌린다
  move(120)
  expect(window.scrollY).toBe(307)
  expect(scrollTo).toHaveBeenCalledTimes(1)
})

it('문서가 창보다 짧게 재어져도 되풀이하지 않는다', () => {
  setHeight(590)
  vi.stubGlobal('scrollY', 0)
  render(<RemoveScrollBar />)
  move(0)
  expect(scrollTo).not.toHaveBeenCalled()
})

/** 시트 하나를 그린다. 제목에 포커스가 있는 채로 시작한다(시트를 열면 그렇다). */
function renderSheet(platform: string, maxTouchPoints: number) {
  vi.stubGlobal('navigator', { platform, maxTouchPoints })
  const { getByRole, getByLabelText } = render(
    <div role="dialog" tabIndex={-1}>
      <h2 tabIndex={-1}>제목</h2>
      <input aria-label="최소" />
      <button>조회</button>
      <RemoveScrollBar />
    </div>,
  )
  getByRole('heading').focus()
  return { dialog: getByRole('dialog'), input: getByLabelText('최소'), button: getByRole('button') }
}

it.each([
  ['iPhone', 5],
  ['MacIntel', 5], // iPadOS
])('iOS(%s): 칸으로 옮기는 포커스는 화면을 밀지 않게 먼저 두고, 갈 곳이 없으면 시트에 둔다', (platform, touch) => {
  const { dialog, input, button } = renderSheet(platform, touch)
  const focus = vi.spyOn(HTMLElement.prototype, 'focus')

  input.focus()
  expect(focus).toHaveBeenLastCalledWith({ preventScroll: true })
  expect(document.activeElement).toBe(input)

  focus.mockClear()
  button.focus()
  expect(focus).toHaveBeenCalledTimes(1)
  expect(document.activeElement).toBe(button)

  input.focus()
  input.blur()
  expect(document.activeElement).toBe(dialog)
  focus.mockRestore()
})

it.each([
  ['Linux armv8l', 5], // Android
  ['MacIntel', 0],
])('iOS가 아니면(%s) 먼저 포커스하지 않는다: 커서가 누른 자리로 가야 한다', (platform, touch) => {
  const { input } = renderSheet(platform, touch)
  const focus = vi.spyOn(HTMLElement.prototype, 'focus')

  input.focus()
  expect(focus).toHaveBeenCalledTimes(1)
  input.blur()
  expect(focus).toHaveBeenCalledTimes(1)
  expect(document.activeElement).toBe(document.body)
  focus.mockRestore()
})
