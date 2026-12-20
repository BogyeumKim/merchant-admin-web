import { describe, expect, it } from 'vitest'

import { formatStatuses, isSearchTooShort, parseStatuses, searchQueryOf } from './list-params'

const OPTIONS = [{ value: 'completed' }, { value: 'canceled' }, { value: 'partiallyCanceled' }]
const TX_LENGTH = { min: 2, max: 50 }

describe('parseStatuses', () => {
  it('쉼표로 이은 상태를 선택지 순서로, 중복 없이 읽는다', () => {
    expect(parseStatuses('partiallyCanceled,canceled,canceled', OPTIONS, 3)).toEqual(['canceled', 'partiallyCanceled'])
  })

  it('앱 딥링크의 한 값(`status=canceled`)도 같은 규칙으로 읽는다', () => {
    expect(parseStatuses('canceled', OPTIONS, 3)).toEqual(['canceled'])
  })

  it('모르는 값·빈 값·없는 값은 버려 전체가 된다', () => {
    expect(parseStatuses('approved,unknown', OPTIONS, 3)).toEqual([])
    expect(parseStatuses('', OPTIONS, 3)).toEqual([])
    expect(parseStatuses(null, OPTIONS, 3)).toEqual([])
  })

  it('탭으로 고르는 목록(max 1)은 선택지 순서의 첫 값 하나만 남긴다', () => {
    expect(parseStatuses('canceled,completed', OPTIONS, 1)).toEqual(['completed'])
  })
})

describe('formatStatuses', () => {
  it('여러 상태는 쉼표 한 값, 비었으면 주소에서 뺀다', () => {
    expect(formatStatuses(['canceled', 'partiallyCanceled'])).toBe('canceled,partiallyCanceled')
    expect(formatStatuses([])).toBeUndefined()
  })

  it('만든 값을 다시 읽으면 같은 목록이다', () => {
    const statuses = ['completed', 'partiallyCanceled']
    expect(parseStatuses(formatStatuses(statuses) ?? null, OPTIONS, 3)).toEqual(statuses)
  })
})

describe('searchQueryOf', () => {
  it('앞뒤 공백을 빼고, 최소 길이보다 짧으면 찾지 않는다', () => {
    expect(searchQueryOf('  a ', TX_LENGTH)).toBeUndefined()
    expect(searchQueryOf('   ', TX_LENGTH)).toBeUndefined()
    expect(searchQueryOf(' 도시 ', TX_LENGTH)).toBe('도시')
  })

  it('최대 길이를 넘으면 앞부분만 보낸다', () => {
    expect(searchQueryOf('1'.repeat(60), TX_LENGTH)).toBe('1'.repeat(50))
  })

  it('규칙이 없는 목록은 한 글자부터 찾는다', () => {
    expect(searchQueryOf(' a ', undefined)).toBe('a')
    expect(searchQueryOf('  ', undefined)).toBeUndefined()
  })
})

describe('isSearchTooShort', () => {
  it('글자를 넣었지만 최소 길이보다 짧을 때만 참', () => {
    expect(isSearchTooShort('a', TX_LENGTH)).toBe(true)
    expect(isSearchTooShort(' ', TX_LENGTH)).toBe(false)
    expect(isSearchTooShort('ab', TX_LENGTH)).toBe(false)
    expect(isSearchTooShort('a', undefined)).toBe(false)
  })
})
