import { describe, expect, it } from 'vitest'

import { formatPhoneInput, isValidMobilePhone, toPhoneDigits } from './phone'

describe('toPhoneDigits', () => {
  it('하이픈·공백을 빼고 숫자만 남긴다', () => {
    expect(toPhoneDigits('010-1234-5678')).toBe('01012345678')
    expect(toPhoneDigits(' 010 1234 5678 ')).toBe('01012345678')
  })

  it('국제 형식(+82)으로 붙여넣은 번호를 국내 번호로 바꾼다', () => {
    expect(toPhoneDigits('+82 10-1234-5678')).toBe('01012345678')
    expect(toPhoneDigits('+821012345678')).toBe('01012345678')
    expect(toPhoneDigits('+82 010-1234-5678')).toBe('01012345678')
    expect(toPhoneDigits('+82 11-123-4567')).toBe('0111234567')
  })

  it('국내 번호는 그대로 둔다', () => {
    expect(toPhoneDigits('0111234567')).toBe('0111234567')
  })

  it('11자리를 넘으면 자른다', () => {
    expect(toPhoneDigits('010123456789')).toBe('01012345678')
  })
})

describe('formatPhoneInput', () => {
  it('010은 3-4-4로 끊는다(덜 입력해도 앞에서부터)', () => {
    expect(formatPhoneInput('01012345678')).toBe('010-1234-5678')
    expect(formatPhoneInput('0101234')).toBe('010-1234')
    expect(formatPhoneInput('01012345')).toBe('010-1234-5')
  })

  it('그 밖의 01X는 10자리 3-3-4, 11자리 3-4-4', () => {
    expect(formatPhoneInput('0111234567')).toBe('011-123-4567')
    expect(formatPhoneInput('01112345678')).toBe('011-1234-5678')
  })

  it('붙여넣은 국제 형식도 국내 모양으로 보여 준다', () => {
    expect(formatPhoneInput('+82 10-1234-5678')).toBe('010-1234-5678')
  })
})

describe('isValidMobilePhone', () => {
  it('010은 11자리만, 011·016~019는 10~11자리', () => {
    expect(isValidMobilePhone('01012345678')).toBe(true)
    expect(isValidMobilePhone('0101234567')).toBe(false)
    expect(isValidMobilePhone('0111234567')).toBe(true)
    expect(isValidMobilePhone('01912345678')).toBe(true)
    expect(isValidMobilePhone('0121234567')).toBe(false)
  })
})
