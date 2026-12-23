// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { RemoveScrollBar } from './remove-scroll-bar'

afterEach(() => vi.unstubAllGlobals())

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
