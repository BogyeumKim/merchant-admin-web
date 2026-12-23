// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { SearchField } from './search-field'

afterEach(cleanup)

it('검색칸 밖을 끌면 검색어를 남긴 채 포커스(키보드)만 내리고, 칸 안을 끌면 그대로 둔다', () => {
  const onValueChange = vi.fn()
  render(
    <>
      <SearchField value="테스트" onValueChange={onValueChange} label="검색" clearLabel="지우기" />
      <p>목록</p>
    </>,
  )
  const input = screen.getByRole<HTMLInputElement>('searchbox', { name: '검색' })
  act(() => input.focus())

  fireEvent.touchMove(input)
  expect(document.activeElement).toBe(input)

  fireEvent.touchMove(screen.getByText('목록'))
  expect(document.activeElement).not.toBe(input)
  expect(input.value).toBe('테스트')
  expect(onValueChange).not.toHaveBeenCalled()
})
