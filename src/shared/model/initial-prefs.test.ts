import { describe, expect, it } from 'vitest'

import { parseInitialPrefs } from './initial-prefs'

describe('parseInitialPrefs: 첫 화면 테마·언어 쿼리', () => {
  it('theme·lang을 읽고 그 키만 지운다(다른 쿼리는 원문 그대로)', () => {
    expect(parseInitialPrefs('?period=week&theme=dark&q=%EA%B0%80+1&lang=en')).toEqual({
      prefs: { colorScheme: 'dark', locale: 'en' },
      rest: '?period=week&q=%EA%B0%80+1',
      found: true,
    })
  })

  it('허용 목록 밖 값은 무시하되 키는 지운다', () => {
    expect(parseInitialPrefs('?theme=sepia&lang=%E0&x=1')).toEqual({ prefs: {}, rest: '?x=1', found: true })
  })

  it('같은 키가 여러 번이면 첫 값만 본다', () => {
    expect(parseInitialPrefs('?theme=light&theme=dark').prefs).toEqual({ colorScheme: 'light' })
  })

  it('theme·lang이 없으면 found가 false다', () => {
    expect(parseInitialPrefs('?period=week')).toEqual({ prefs: {}, rest: '?period=week', found: false })
  })
})
