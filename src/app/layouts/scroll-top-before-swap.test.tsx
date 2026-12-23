// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { ScrollTopBeforeSwap } from './scroll-top-before-swap'

it('화면이 바뀔 때만, 이전 화면이 아직 있을 때 맨 위로 올린다', () => {
  const shown: (string | null)[] = []
  vi.stubGlobal('scrollTo', () => shown.push(document.body.textContent))
  const view = (key: string, query = '') => (
    <>
      <ScrollTopBeforeSwap screenKey={key} />
      <div key={key}>{key + query}</div>
    </>
  )
  const { rerender } = render(view('정산'))
  rerender(view('정산', '?a=1'))
  expect(shown).toEqual([])
  rerender(view('부가세'))
  expect(shown).toEqual(['정산?a=1'])
  vi.unstubAllGlobals()
})
