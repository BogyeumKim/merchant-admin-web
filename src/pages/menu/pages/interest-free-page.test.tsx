// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'

import { addDays, todayKey } from '@/shared/lib/date'

import { InterestFreePage } from './interest-free-page'

const today = todayKey()
const event = (id: string, issuerName: string, from: string) => ({ id, issuerName, from, months: [2, 3] })

vi.mock('@/entities/support', () => ({
  useInterestFreeEventsData: () => ({
    data: {
      items: [
        event('1', '예시카드 A', today),
        event('2', '예시카드 A', today),
        event('3', '예시카드 B', addDays(today, -3)),
        event('4', '예시카드 C', addDays(today, 1)),
      ],
    },
  }),
}))

// jsdom에는 없다(`PageHeader`가 높이를 잰다).
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe = vi.fn()
    disconnect = vi.fn()
  },
)
afterEach(cleanup)

it('진행 중인 카드사만 세고, 행사가 여러 개인 카드사는 한 곳으로 센다', () => {
  render(<InterestFreePage />, { wrapper: MemoryRouter })
  expect(screen.getByText('진행 중인 카드사 2곳')).toBeTruthy()
  expect(screen.getByText('곧 시작해요')).toBeTruthy()
})
