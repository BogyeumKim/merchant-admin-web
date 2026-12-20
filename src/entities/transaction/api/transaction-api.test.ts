import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api'

import { fetchTransaction } from './transaction-api'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchTransaction: 경로에 넣는 id 검사', () => {
  it.each(['../summary', 'a/b', '%2e%2e', ''])(
    '모양이 틀린 id(%s)는 요청하지 않고 "없는 거래"로 끝낸다',
    async (id) => {
      const fetchSpy = vi.fn()
      vi.stubGlobal('fetch', fetchSpy)

      const result = fetchTransaction(id)
      await expect(result).rejects.toBeInstanceOf(ApiError)
      await expect(result).rejects.toMatchObject({ status: 400, code: 'TRANSACTION_NOT_FOUND' })
      expect(fetchSpy).not.toHaveBeenCalled()
    },
  )
})
