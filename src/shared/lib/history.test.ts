// @vitest-environment jsdom
import { createBrowserRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'

import { historyIndex, routerHistoryIndex, routerHistoryState } from './history'

/**
 * React Router가 `history.state`에 쓰는 내부 모양(`{ usr, key, idx }`)을 고정한다.
 * 뒤로가기 판단(`historyIndex`)·첫 주소 처리(`app/nav-open.ts`)가 이 모양에 기댄다. 라우터를 올렸을 때 모양이 바뀌면 여기서 깨진다.
 */

const routes = [{ path: '/', children: [{ index: true }, { path: 'a' }, { path: 'b' }] }]

type Router = ReturnType<typeof createBrowserRouter>
let router: Router | null = null

function makeRouter(): Router {
  router = createBrowserRouter(routes)
  return router
}

/** 브라우저가 popstate를 보내 라우터가 옮겨 갈 때까지 기다린다(jsdom의 history.go는 비동기). */
function waitForPath(target: Router, pathname: string): Promise<void> {
  return new Promise((resolve) => {
    if (target.state.location.pathname === pathname) {
      resolve()
      return
    }
    const unsubscribe = target.subscribe((state) => {
      if (state.location.pathname !== pathname) return
      unsubscribe()
      resolve()
    })
  })
}

afterEach(() => {
  router?.dispose()
  router = null
  window.history.replaceState(null, '', '/')
})

describe('React Router의 history.state 모양', () => {
  it('처음 연 항목에는 idx 0만 더하고, 이동할 때마다 { usr, key, idx }를 쓴다', async () => {
    const r = makeRouter()
    expect(window.history.state).toEqual({ idx: 0 })
    expect(r.state.location.key).toBe('default')
    expect(historyIndex()).toBe(0)

    await r.navigate('/a', { state: { from: 'test' } })
    const state: unknown = window.history.state
    expect(state).toMatchObject({ usr: { from: 'test' }, idx: 1 })
    expect(state).toHaveProperty('key', r.state.location.key)
    expect(historyIndex()).toBe(1)

    await r.navigate('/b', { replace: true })
    expect(historyIndex()).toBe(1)

    await r.navigate(-1)
    await waitForPath(r, '/')
    expect(historyIndex()).toBe(0)
  })

  it('라우터를 만들기 전에 routerHistoryState로 쓴 항목을 라우터가 그대로 이어 쓴다(첫 주소 처리)', async () => {
    window.history.replaceState(routerHistoryState('tab-root', 0), '', '/')
    window.history.pushState(routerHistoryState('default', 1), '', '/a')

    const r = makeRouter()
    expect(r.state.location.pathname).toBe('/a')
    expect(r.state.location.key).toBe('default')
    expect(historyIndex()).toBe(1)

    await r.navigate('/b')
    expect(historyIndex()).toBe(2)

    await r.navigate(-2)
    await waitForPath(r, '/')
    expect(r.state.location.key).toBe('tab-root')
    expect(historyIndex()).toBe(0)
  })

  it('라우터가 쓰지 않은 state는 위치로 읽지 않는다', () => {
    expect(routerHistoryIndex(null)).toBeNull()
    expect(routerHistoryIndex({ key: 'k' })).toBeNull()
    expect(routerHistoryIndex({ key: 'k', idx: -1 })).toBeNull()
    expect(routerHistoryIndex({ idx: 1 })).toBe(1)
    expect(routerHistoryIndex({ usr: null, key: 'k', idx: 2 })).toBe(2)
  })
})
