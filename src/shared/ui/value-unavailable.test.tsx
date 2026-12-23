// @vitest-environment jsdom
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { ApiError, type ErrorCode } from '@/shared/api'

import { ValueUnavailable } from './value-unavailable'

afterEach(cleanup)

function Value({ code }: { code: ErrorCode }) {
  const query = useQuery({
    queryKey: [code],
    queryFn: () => Promise.reject(new ApiError({ status: 0, code })),
    retry: false,
  })
  return query.isError ? <ValueUnavailable /> : null
}
const open = (...codes: ErrorCode[]) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      {codes.map((code) => (
        <Value key={code} code={code} />
      ))}
    </QueryClientProvider>,
  )

describe('ValueUnavailable: 스크린리더가 읽는 말', () => {
  it('서버 API가 없는 자료뿐이면 "준비 중"', async () => {
    open('NOT_READY')
    expect(await screen.findByText('준비 중')).toBeTruthy()
  })

  it('진짜 실패가 섞이면 "불러오지 못함"', async () => {
    open('NOT_READY', 'UNKNOWN')
    await waitFor(() => expect(screen.getAllByText('불러오지 못함')).toHaveLength(2))
  })
})
