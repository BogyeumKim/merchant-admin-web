import { expect, it } from 'vitest'

import { isOngoing } from './sales-insights'

it('기간의 마지막 날까지는 진행 중이고, 다음 날부터 끝난 기간이다', () => {
  expect(isOngoing({ asOf: '2026-12-30', to: '2026-12-31' }, '2026-12-30')).toBe(true)
  expect(isOngoing({ asOf: '2026-12-31', to: '2026-12-31' }, '2026-12-31')).toBe(true)
  expect(isOngoing({ asOf: '2026-12-31', to: '2026-12-31' }, '2027-01-01')).toBe(false)
})
