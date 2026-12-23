// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api'

const { fetchMerchant, fetchScopeNodes } = vi.hoisted(() => ({ fetchMerchant: vi.fn(), fetchScopeNodes: vi.fn() }))
vi.mock('../api/merchant-detail-api', () => ({ fetchMerchant }))
vi.mock('../api/scope-node-api', () => ({ fetchScopeNodes, SCOPE_NODE_MAX_SIZE: 50 }))

import { applyScopeFromApp, clearScope, useScopeSelection } from './scope-store'

const selected = () => renderHook(() => useScopeSelection()).result.current

beforeEach(() => {
  vi.clearAllMocks()
  clearScope()
})

it('다른 탭에서 고른 범위의 이름을 서버에서 찾는다', async () => {
  fetchScopeNodes.mockResolvedValue({ items: [{ id: 'g1', name: '테스트 그룹' }], totalCount: 1 })
  await applyScopeFromApp('gid:g1')
  expect(selected()).toEqual({ level: 'gid', id: 'g1', name: '테스트 그룹' })
})

it('볼 수 없는 가맹점·단계는 버린다', async () => {
  fetchMerchant.mockRejectedValue(new ApiError({ status: 404, code: 'MERCHANT_NOT_FOUND' }))
  fetchScopeNodes.mockResolvedValue({ items: [], totalCount: 0 })
  await applyScopeFromApp('mid:other')
  await applyScopeFromApp('gid:other')
  expect(selected()).toBeNull()
})

it('이름을 찾는 동안 로그아웃하면 반영하지 않는다', async () => {
  let finish!: (merchant: { merchantName: string }) => void
  fetchMerchant.mockReturnValue(new Promise((resolve) => (finish = resolve)))
  const pending = applyScopeFromApp('mid:m1')
  clearScope()
  finish({ merchantName: '테스트 가맹점 1호점' })
  await pending
  expect(selected()).toBeNull()
})
