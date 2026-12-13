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

  it('서버 응답 예시(서버 main d106b7c)의 data를 읽는다', () => {
    const phone = badRequest({
      fieldErrors: [{ field: 'customerPhone', reason: '휴대전화 번호 형식이 올바르지 않습니다' }],
    })
    expect(paymentRequestRejectedFields(phone)).toEqual(['customerPhone'])
    // 웹에 칸이 없는 필드(channel·merchantId)만 짚으면 빈 배열: 시트 안 "입력한 내용을 다시 확인해 주세요"로 안내한다.
    const merchant = badRequest({ fieldErrors: [{ field: 'merchantId', reason: 'x' }] })
    expect(paymentRequestRejectedFields(merchant)).toEqual([])
  })

  it('BAD_REQUEST가 아니면 빈 배열', () => {
    const error = { code: 'MERCHANT_NOT_FOUND' as const, extras: { fieldErrors: [{ field: 'amount' }] } }
    expect(paymentRequestRejectedFields(error)).toEqual([])
  })
})
