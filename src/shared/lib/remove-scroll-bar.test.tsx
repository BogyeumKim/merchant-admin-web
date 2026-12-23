// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { RemoveScrollBar } from './remove-scroll-bar'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('잠긴 동안 문서가 움직이면 되돌리고, 풀리면 그대로 둔다', () => {
  vi.stubGlobal('scrollY', 627)
  const scrollTo = vi.fn((_x: number, y: number) => vi.stubGlobal('scrollY', y))
  vi.stubGlobal('scrollTo', scrollTo)
  const move = (y: number) => {
    vi.stubGlobal('scrollY', y)
    window.dispatchEvent(new Event('scroll'))
  }

  const { unmount } = render(<RemoveScrollBar />)
  move(813)
  expect(window.scrollY).toBe(627)

  unmount()
  move(100)
  expect(window.scrollY).toBe(100)
  expect(scrollTo).toHaveBeenCalledTimes(1)
})

it('칸으로 옮기는 포커스는 화면을 밀지 않게 먼저 두고, 갈 곳이 없으면 시트에 둔다', () => {
  const { getByRole, getByLabelText } = render(
    <div role="dialog" tabIndex={-1}>
      <h2 tabIndex={-1}>제목</h2>
      <input aria-label="최소" />
      <button>조회</button>
      <RemoveScrollBar />
    </div>,
  )
  const input = getByLabelText('최소')
  const button = getByRole('button')
  getByRole('heading').focus()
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
  expect(document.activeElement).toBe(getByRole('dialog'))
  focus.mockRestore()
})
