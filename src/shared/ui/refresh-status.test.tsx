// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { updatePrefs } from '@/shared/model/prefs-store'

import { RefreshStatus } from './refresh-status'

beforeEach(() => {
  vi.useFakeTimers()
  updatePrefs({ locale: 'ko' })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('오늘 받은 값은 시각만, 날이 바뀐 뒤 앱으로 돌아오면 다시 받지 않고 날짜를 붙인다', () => {
  const received = new Date('2026-12-26T14:40:00+09:00')
  vi.setSystemTime(received)
  const onRefresh = vi.fn()
  render(<RefreshStatus updatedAt={received.getTime()} refreshing={false} failed={false} onRefresh={onRefresh} />)
  expect(screen.getByText('14:40 기준')).toBeTruthy()

  vi.setSystemTime(new Date('2026-12-27T09:00:00+09:00'))
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
  expect(screen.getByText('12월 26일 14:40 기준')).toBeTruthy()
  expect(onRefresh).not.toHaveBeenCalled()
})
