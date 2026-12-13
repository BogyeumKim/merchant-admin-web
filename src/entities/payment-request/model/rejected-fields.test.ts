import { describe, expect, it } from 'vitest'

import { paymentRequestRejectedFields } from './rejected-fields'

const badRequest = (data: Record<string, unknown>) => ({ code: 'BAD_REQUEST' as const, extras: data })

describe('paymentRequestRejectedFields', () => {
  it('서버가 짚은 아는 칸만 입력 순서로 돌려준다', () => {
    const error = badRequest({
      fieldErrors: [
        { field: 'customerName', reason: 'x' },
        { field: 'unknownField', reason: 'x' },
        { field: 'productName', reason: 'x' },
      ],
    })
    expect(paymentRequestRejectedFields(error)).toEqual(['productName', 'customerName'])
  })

  it('칸 정보가 없거나 모양이 다르면 빈 배열', () => {
    expect(paymentRequestRejectedFields(badRequest({}))).toEqual([])
    expect(paymentRequestRejectedFields(badRequest({ fieldErrors: 'oops' }))).toEqual([])
  })

  it('BAD_REQUEST가 아니면 빈 배열', () => {
    const error = { code: 'MERCHANT_NOT_FOUND' as const, extras: { fieldErrors: [{ field: 'amount' }] } }
    expect(paymentRequestRejectedFields(error)).toEqual([])
  })
})
