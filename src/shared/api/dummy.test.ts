import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { dummyResponse } from './dummy'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('dummyResponse', () => {
  it('개발·테스트에서는 예시 값을 준다', async () => {
    await expect(dummyResponse(z.number(), () => 1, { delayMs: 0 })).resolves.toBe(1)
  })

  it('운영 빌드에서는 예시 값을 만들지 않고 "준비 중" 오류로 끝난다', async () => {
    vi.stubEnv('PROD', true)
    const build = vi.fn(() => 1)
    await expect(dummyResponse(z.number(), build, { delayMs: 0 })).rejects.toMatchObject({ code: 'NOT_READY' })
    expect(build).not.toHaveBeenCalled()
  })
})
