import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { adoptToken } from '@/shared/auth'

import { fetchNotice, fetchNotices } from './notice-api'

let gen = 0
const respond = (body: unknown, status = 200) => {
  const fetchSpy = vi.fn<(path: string) => Promise<Response>>(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  )
  vi.stubGlobal('fetch', fetchSpy)
  return fetchSpy
}

beforeEach(() => {
  vi.stubGlobal('window', { ReactNativeWebView: { postMessage: vi.fn() } })
  adoptToken({ token: 'x.e30.x', gen: ++gen, appVersion: null, appPlatform: null })
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const notice = { id: '12', category: 'general', title: '테스트 공지', date: '2026-12-01' }

describe('공지 API', () => {
  it('다음 쪽 커서를 그대로 보내고, 마지막 쪽이면 더 부르지 않게 한다', async () => {
    const fetchSpy = respond({ items: [notice], hasNext: false })
    expect(await fetchNotices({}, { cursor: 'abc' })).toEqual({ items: [notice], nextCursor: null })
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/notices?cursor=abc')
  })

  it('사진만 있는 공지도 받는다', async () => {
    const image = { url: '/files/test.png', width: 10, height: 10 }
    respond({ ...notice, body: '', image })
    expect(await fetchNotice('12')).toMatchObject({ body: '', image })
  })

  it('안 보이는 공지는 없음 오류이고, 모양이 틀린 id는 요청하지 않는다', async () => {
    const fetchSpy = respond({ code: 'NOTICE_NOT_FOUND' }, 400)
    await expect(fetchNotice('99')).rejects.toMatchObject({ code: 'NOTICE_NOT_FOUND' })
    await expect(fetchNotice('../9')).rejects.toMatchObject({ code: 'NOTICE_NOT_FOUND' })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })
})
