import { describe, expect, it } from 'vitest'

import { takeQueryParams } from './query'

describe('takeQueryParams', () => {
  it('자기 키의 첫 값을 읽고, 자기 키만 빼고 나머지는 원문 그대로 둔다', () => {
    const result = takeQueryParams('?theme=dark&a=%20x+y&theme=light&b&lang=en&c=%E0', ['theme', 'lang'])
    expect(result.values).toEqual({ theme: 'dark', lang: 'en' })
    expect(result.rest).toBe('?a=%20x+y&b&c=%E0')
    expect(result.found).toBe(true)
  })

  it('물음표 없는 쿼리도 받는다', () => {
    expect(takeQueryParams('period=week&x=1', ['period'])).toEqual({
      values: { period: 'week' },
      rest: '?x=1',
      found: true,
    })
  })

  it('키가 없으면 값은 null이고 쿼리는 그대로다', () => {
    expect(takeQueryParams('?a=1&b=2', ['theme'])).toEqual({ values: { theme: null }, rest: '?a=1&b=2', found: false })
    expect(takeQueryParams('', ['theme'])).toEqual({ values: { theme: null }, rest: '', found: false })
  })

  it('URLSearchParams와 같이 키·값을 디코드해 읽는다(+는 공백, 디코드할 수 없는 바이트는 U+FFFD)', () => {
    const result = takeQueryParams('?%74heme=a+b&lang=%E0', ['theme', 'lang'])
    expect(result.values).toEqual({ theme: 'a b', lang: '\uFFFD' })
    expect(result.rest).toBe('')
  })

  it('값이 비었거나 키만 있어도 자기 키로 보고 지운다', () => {
    expect(takeQueryParams('?theme&x=1', ['theme'])).toEqual({ values: { theme: '' }, rest: '?x=1', found: true })
  })
})
