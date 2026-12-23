import { MutationObserver, onlineManager } from '@tanstack/react-query'
import { afterEach, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api'

import { queryClient } from './query-client'

afterEach(() => {
  onlineManager.setOnline(true)
  queryClient.clear()
})

it('끊긴 동안 보낸 요청은 바로 실패하고, 다시 연결돼도 뒤늦게 보내지 않는다', async () => {
  onlineManager.setOnline(false)
  const send = vi.fn(() => Promise.reject(new ApiError({ status: 0, code: 'NETWORK_ERROR' })))
  const observer = new MutationObserver(queryClient, { mutationFn: send })

  await expect(observer.mutate()).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
  onlineManager.setOnline(true)
  await queryClient.resumePausedMutations()

  expect(send).toHaveBeenCalledTimes(1)
})
