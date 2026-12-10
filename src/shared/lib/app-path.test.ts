import { describe, expect, it } from 'vitest'

import { routerBasename, toAppPath, toDocumentPath } from './app-path'

// 테스트는 Vite base 설정 없이 돌므로(기본 `/`) 운영 값 `/web/`을 직접 넘긴다.
const BASE = '/web/'

describe('toAppPath: 문서 경로 → 라우트 경로(앱 메시지·nav.state에 싣는 값)', () => {
  it('접두를 뗀다', () => {
    expect(toAppPath('/web/menu', BASE)).toBe('/menu')
    expect(toAppPath('/web/menu/faq', BASE)).toBe('/menu/faq')
    expect(toAppPath('/web/transactions/history/abc', BASE)).toBe('/transactions/history/abc')
  })

  it('접두 자체는 루트', () => {
    expect(toAppPath('/web', BASE)).toBe('/')
    expect(toAppPath('/web/', BASE)).toBe('/')
  })

  it('접두 밖 경로는 이 앱의 화면이 아니다', () => {
    expect(toAppPath('/menu', BASE)).toBeNull()
    expect(toAppPath('/api/menu', BASE)).toBeNull()
    expect(toAppPath('/webmenu', BASE)).toBeNull()
    expect(toAppPath('/WEB/menu', BASE)).toBeNull()
  })

  it('접두가 없으면(base `/`) 그대로', () => {
    expect(toAppPath('/menu', '/')).toBe('/menu')
  })
})

describe('toDocumentPath: 라우트 경로 → 문서 주소', () => {
  it('접두를 붙이고 쿼리는 그대로 둔다', () => {
    expect(toDocumentPath('/menu', BASE)).toBe('/web/menu')
    expect(toDocumentPath('/transactions/history?period=today', BASE)).toBe('/web/transactions/history?period=today')
    expect(toDocumentPath('/menu', '/')).toBe('/menu')
  })

  it('왕복하면 같은 라우트 경로', () => {
    for (const path of ['/menu', '/menu/faq', '/settlement/history/x1']) {
      expect(toAppPath(toDocumentPath(path, BASE), BASE)).toBe(path)
    }
  })
})

describe('routerBasename', () => {
  it('끝 `/`를 뺀다', () => {
    expect(routerBasename(BASE)).toBe('/web')
    expect(routerBasename('/')).toBe('/')
  })
})
