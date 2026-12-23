import { expect, it } from 'vitest'

import { valueScale, valueTicks } from './chart-scale'

it('음수가 없으면 0부터', () => {
  expect(valueTicks(valueScale([0, 80, 100]))).toEqual([0, 50, 100])
})

it('음수는 위쪽과 같은 간격으로 내려가고 0선이 눈금에 있다', () => {
  expect(valueTicks(valueScale([100, -10]))).toEqual([-50, 0, 50, 100])
  expect(valueTicks(valueScale([10, -100]))).toEqual([-100, -50, 0, 50, 100])
})

it('모두 음수이거나 비어도 눈금이 있다', () => {
  expect(valueTicks(valueScale([-100]))).toEqual([-100, -50, 0, 50, 100])
  expect(valueTicks(valueScale([]))).toEqual([0, 0.5, 1])
})
