import { expect, it } from 'vitest'

import { monthRanges } from './month-ranges'

it('이어진 개월만 묶는다', () => {
  expect(monthRanges([12, 2, 3, 4, 6, 10, 11])).toBe('2~4, 6, 10~12')
  expect(monthRanges([3])).toBe('3')
  expect(monthRanges([])).toBe('')
})
