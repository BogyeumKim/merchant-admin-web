import { beforeEach, expect, it, vi } from 'vitest'
import { z } from 'zod'

const { postToApp, reportApiError } = vi.hoisted(() => ({ postToApp: vi.fn(), reportApiError: vi.fn() }))
vi.mock('@/shared/bridge', () => ({ postToApp }))
vi.mock('@/shared/lib/report-error', () => ({ reportApiError }))
vi.mock('@/shared/auth', () => ({
  getToken: () => Promise.resolve('test'),
  getGeneration: () => 1,
  getAppVersionHeaders: () => ({}),
  reportUnauthorized: vi.fn(),
}))

import { apiJson } from './client'

beforeEach(() => vi.clearAllMocks())

it.each([200, 503])('본문을 받는 중 화면이 취소하면 서버 잘못으로 알리지 않는다(%i)', async (status) => {
  const controller = new AbortController()
  const response = new Response('{}', { status })
  vi.spyOn(response, 'json').mockImplementation(() => {
    controller.abort()
    return Promise.reject(new DOMException('aborted', 'AbortError'))
  })
  vi.stubGlobal('fetch', () => Promise.resolve(response))

  await expect(apiJson('/api/x', z.object({}), { signal: controller.signal })).rejects.toThrow('aborted')
  expect(reportApiError).not.toHaveBeenCalled()
  expect(postToApp).not.toHaveBeenCalledWith('api.blocking', expect.anything())
})

it('본문이 계약과 다르면 알린다', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('[]')))
  await expect(apiJson('/api/x', z.object({}))).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
  expect(reportApiError).toHaveBeenCalledWith(200, 'INVALID_RESPONSE')
})
