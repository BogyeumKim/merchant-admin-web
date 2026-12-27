// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createPortal } from 'react-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { Page } from './page'
import { RefreshStatus } from './refresh-status'

let finish: (() => void)[] = []
const refresh = vi.fn(() => new Promise<void>((resolve) => finish.push(resolve)))
const secondRefresh = vi.fn(() => Promise.reject(new Error('failed')))

beforeEach(() => {
  finish = []
  vi.stubGlobal('scrollY', 0)
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

function open(pullToRefresh = true, refreshing = false) {
  render(
    <Page pullToRefresh={pullToRefresh}>
      <p>내용</p>
      <RefreshStatus updatedAt={1} refreshing={refreshing} failed={false} onRefresh={refresh} />
      <RefreshStatus updatedAt={1} refreshing={false} failed={false} onRefresh={secondRefresh} />
      {createPortal(<p>시트</p>, document.body)}
    </Page>,
  )
}
const at = (x: number, y: number) => ({ touches: [{ clientX: x, clientY: y }] })
/** 손가락을 (100, 100)에 대고 차례로 옮긴다. */
function drag(points: [x: number, y: number][], on = '내용') {
  const target = screen.getByText(on)
  fireEvent.touchStart(target, at(100, 100))
  for (const [x, y] of points) fireEvent.touchMove(target, at(x, y))
  return { release: () => fireEvent.touchEnd(target, { touches: [] }), target }
}
const indicatorShown = () => document.querySelector<HTMLElement>('[data-slot="pull-indicator"]')?.hidden === false

it('맨 위에서 끝까지 끌면 화면의 새로고침을 모두 한 번 부르고, 하나가 실패해도 모두 끝나면 표시기가 사라진다', async () => {
  open()
  const pull = drag([
    [100, 120],
    [102, 260],
  ])
  expect(indicatorShown()).toBe(true)
  expect(refresh).not.toHaveBeenCalled()
  pull.release()
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(secondRefresh).toHaveBeenCalledTimes(1)

  drag([[100, 300]]).release()
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(indicatorShown()).toBe(true)

  await act(async () => {
    for (const done of finish) done()
    await Promise.resolve()
  })
  expect(indicatorShown()).toBe(false)
  drag([[100, 300]]).release()
  expect(refresh).toHaveBeenCalledTimes(2)
})

it.each<[string, [number, number][]]>([
  ['덜 끌면', [[100, 180]]],
  [
    '끌었다가 되돌리면',
    [
      [100, 300],
      [100, 110],
    ],
  ],
  [
    '가로로 먼저 움직이면(칩·차트)',
    [
      [130, 105],
      [130, 300],
    ],
  ],
  [
    '위로 먼저 움직이면(스크롤)',
    [
      [100, 80],
      [100, 300],
    ],
  ],
])('%s 새로 받지 않는다', (_, points) => {
  open()
  drag(points).release()
  expect(refresh).not.toHaveBeenCalled()
  expect(indicatorShown()).toBe(false)
})

it('맨 위가 아니거나, 끄는 중 스크롤·두 손가락·터치 취소면 새로 받지 않는다', () => {
  open()
  vi.stubGlobal('scrollY', 10)
  drag([[100, 300]]).release()

  vi.stubGlobal('scrollY', 0)
  const scrolled = drag([[100, 300]])
  vi.stubGlobal('scrollY', 5)
  fireEvent.touchMove(scrolled.target, at(100, 310))
  scrolled.release()

  vi.stubGlobal('scrollY', 0)
  const pinched = drag([[100, 300]])
  fireEvent.touchMove(pinched.target, { touches: [...at(100, 300).touches, ...at(200, 300).touches] })
  pinched.release()

  const canceled = drag([[100, 300]])
  fireEvent.touchCancel(canceled.target, { touches: [] })
  canceled.release()

  expect(refresh).not.toHaveBeenCalled()
  expect(indicatorShown()).toBe(false)
})

it('시트처럼 밖에 그린 것과 켜지 않은 화면에서는 동작하지 않고, 이미 새로 받는 조회는 다시 부르지 않는다', () => {
  open()
  drag([[100, 300]], '시트').release()
  expect(refresh).not.toHaveBeenCalled()
  cleanup()

  open(false)
  drag([[100, 300]]).release()
  expect(refresh).not.toHaveBeenCalled()
  cleanup()

  open(true, true)
  drag([[100, 300]]).release()
  expect(refresh).not.toHaveBeenCalled()
  expect(secondRefresh).toHaveBeenCalledTimes(1)
})
