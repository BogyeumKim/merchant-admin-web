// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { ListDetailLayout, useReplaceListSearch } from '@/shared/ui/list-detail'
import { Page } from '@/shared/ui/page'

import { RootLayout } from './root-layout'

const layout = vi.hoisted(() => ({ expanded: false, listeners: new Set<() => void>() }))
vi.mock('@/shared/lib/use-expanded-layout', async () => {
  const { useSyncExternalStore } = await import('react')
  const isExpandedLayout = () => layout.expanded
  const subscribe = (listener: () => void) => {
    layout.listeners.add(listener)
    return () => layout.listeners.delete(listener)
  }
  return { isExpandedLayout, useIsExpandedLayout: () => useSyncExternalStore(subscribe, isExpandedLayout) }
})
vi.mock('./use-bridge-navigation', () => ({ useBridgeNavigation: () => undefined }))
vi.mock('@/entities/menu', () => ({ UnavailableSheetHost: () => null }))

/** 접기·펼치기: 폭이 기준(840px)을 넘나든다. */
const setExpanded = (expanded: boolean) =>
  act(() => {
    layout.expanded = expanded
    for (const listener of layout.listeners) listener()
  })

function List() {
  const replaceSearch = useReplaceListSearch()
  return (
    <Page>
      <button onClick={() => replaceSearch('?min=1')}>조건</button>
      <input aria-label="목록 값" />
    </Page>
  )
}
const Detail = () => (
  <Page>
    <input aria-label="상세 값" />
  </Page>
)

function open(entry: string | { pathname: string; state: unknown }) {
  const router = createMemoryRouter(
    [
      {
        element: <RootLayout />,
        children: [
          {
            path: '/list',
            element: (
              <ListDetailLayout>
                <List />
              </ListDetailLayout>
            ),
            children: [{ path: ':id', element: <Detail /> }],
          },
        ],
      },
    ],
    { initialEntries: [entry] },
  )
  render(<RouterProvider router={router} />)
}

const scrollTo = vi.fn()
beforeEach(() => {
  layout.expanded = false
  vi.stubGlobal('scrollTo', scrollTo)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('좁은 창에서 목록 조건을 바꿔도 화면을 새로 만들지 않아 화면 상태와 포커스가 남는다', async () => {
  open('/list')
  const input = screen.getByLabelText<HTMLInputElement>('목록 값')
  input.focus()
  for (let i = 0; i < 2; i++) {
    await act(async () => {
      fireEvent.click(screen.getByText('조건'))
      await Promise.resolve()
    })
    expect(screen.getByLabelText('목록 값')).toBe(input)
    expect(document.activeElement).toBe(input)
  }
})

it('조건을 건 목록을 펼쳤다 접어도 넣던 값과 스크롤 위치가 남는다', async () => {
  open('/list')
  await act(async () => {
    fireEvent.click(screen.getByText('조건'))
    await Promise.resolve()
  })
  const input = screen.getByLabelText<HTMLInputElement>('목록 값')
  input.value = '100000'
  scrollTo.mockClear()

  setExpanded(true)
  expect(screen.getAllByRole('main')).toHaveLength(1)
  setExpanded(false)
  expect(screen.getAllByRole('main')).toHaveLength(1)
  expect(screen.getByLabelText('목록 값')).toBe(input)
  expect(input.value).toBe('100000')
  expect(scrollTo).not.toHaveBeenCalled()
})

it('상세를 연 채 펼치면 상세는 남고, 목록이 쓰게 된 창 스크롤은 맨 위에서 시작한다', () => {
  open({ pathname: '/list/1', state: { split: { key: 'list', depth: 1 } } })
  const input = screen.getByLabelText('상세 값')
  scrollTo.mockClear()

  setExpanded(true)
  expect(screen.getByLabelText('상세 값')).toBe(input)
  expect(screen.getByLabelText('목록 값')).toBeTruthy()
  expect(scrollTo).toHaveBeenCalledWith(0, 0)
})
