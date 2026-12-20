import { describe, expect, it } from 'vitest'

import { decodeUserType } from './user-type'

/** 서명 없는 가짜 JWT(테스트용 더미 값만). */
const base64Url = (text: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
const fakeJwt = (payload: unknown) =>
  `${base64Url(JSON.stringify({ alg: 'none', typ: 'JWT' }))}.${base64Url(JSON.stringify(payload))}.unsigned`

describe('decodeUserType: 액세스 토큰의 userType 클레임', () => {
  it('허용된 값이면 그 값만 돌려준다(다른 클레임은 읽지 않는다)', () => {
    expect(decodeUserType(fakeJwt({ sub: 'test-user', userType: 2, name: '테스트 가맹점 본사' }))).toBe(2)
    expect(decodeUserType(fakeJwt({ userType: 0 }))).toBe(0)
    expect(decodeUserType(fakeJwt({ userType: 9 }))).toBe(9)
  })

  it.each([
    ['허용 목록 밖 숫자', { userType: 7 }],
    ['문자열', { userType: '2' }],
    ['클레임 없음', { sub: 'test-user' }],
    ['payload가 객체가 아님', [2]],
  ])('%s이면 null', (_name, payload) => {
    expect(decodeUserType(fakeJwt(payload))).toBeNull()
  })

  it.each([
    ['JWT 모양이 아님', 'not-a-jwt'],
    ['빈 문자열', ''],
    ['base64url이 아님', 'a.!!!.c'],
    ['payload가 JSON이 아님', `a.${base64Url('{oops')}.c`],
  ])('읽을 수 없는 토큰(%s)은 null', (_name, token) => {
    expect(decodeUserType(token)).toBeNull()
  })
})
