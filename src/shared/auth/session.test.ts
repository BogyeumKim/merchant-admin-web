import { beforeEach, describe, expect, it, vi } from 'vitest'

const { postToApp } = vi.hoisted(() => ({ postToApp: vi.fn() }))
vi.mock('@/shared/bridge', () => ({ postToApp }))

// 세션 모듈은 모듈 변수에 상태를 둔다. 테스트마다 새로 불러와 서로 섞이지 않게 한다.
async function loadSession() {
  vi.resetModules()
  return import('./session')
}

const tokenOf = (token: string, gen: number) => ({ token, gen, appVersion: null, appPlatform: null })

beforeEach(() => {
  postToApp.mockClear()
})

describe('getToken: 토큰 기다리기', () => {
  it('토큰이 오면 기다리던 요청이 그 토큰으로 이어진다', async () => {
    const session = await loadSession()
    const waiting = session.getToken()
    session.adoptToken(tokenOf('token-a', 1))
    await expect(waiting).resolves.toBe('token-a')
  })

  it('토큰이 있으면 바로 돌려준다', async () => {
    const session = await loadSession()
    session.adoptToken(tokenOf('token-a', 1))
    await expect(session.getToken()).resolves.toBe('token-a')
  })

  it('세션이 끝나면 기다리던 요청이 실패하고, 끝난 뒤의 요청은 기다리지 않고 실패한다', async () => {
    const session = await loadSession()
    const waiting = session.getToken()
    session.clearSession()
    await expect(waiting).rejects.toThrow('SESSION_ENDED')
    await expect(session.getToken()).rejects.toThrow('SESSION_ENDED')
  })

  it('신호가 중단되면 실패하고, 이미 중단된 신호는 기다리지 않는다', async () => {
    const session = await loadSession()
    const controller = new AbortController()
    const waiting = session.getToken(controller.signal)
    controller.abort()
    await expect(waiting).rejects.toMatchObject({ name: 'AbortError' })
    await expect(session.getToken(controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('토큰을 받은 뒤에는 신호의 abort 리스너를 뗀다', async () => {
    const session = await loadSession()
    const controller = new AbortController()
    const remove = vi.spyOn(controller.signal, 'removeEventListener')
    const waiting = session.getToken(controller.signal)
    session.adoptToken(tokenOf('token-a', 1))
    await expect(waiting).resolves.toBe('token-a')
    expect(remove).toHaveBeenCalledWith('abort', expect.any(Function))
  })
})

describe('adoptToken: 늦게 온 토큰', () => {
  it('더 낮은 세대 토큰은 무시한다', async () => {
    const session = await loadSession()
    session.adoptToken(tokenOf('token-b', 2))
    session.adoptToken(tokenOf('token-a', 1))
    await expect(session.getToken()).resolves.toBe('token-b')
    expect(session.getGeneration()).toBe(2)
  })

  it('세션 중에는 같은 세대 토큰을 다시 받는다(앱이 같은 토큰을 다시 보낸 경우)', async () => {
    const session = await loadSession()
    session.adoptToken(tokenOf('token-a', 1))
    session.adoptToken(tokenOf('token-a', 1))
    await expect(session.getToken()).resolves.toBe('token-a')
  })

  it('로그아웃(auth.cleared) 뒤 같은 세대 토큰은 끝난 세션을 되살리지 않는다', async () => {
    const session = await loadSession()
    session.adoptToken(tokenOf('token-a', 1))
    session.clearSession()
    session.adoptToken(tokenOf('token-a', 1))
    await expect(session.getToken()).rejects.toThrow('SESSION_ENDED')
  })

  it('401로 끝난 뒤 같은 세대 토큰은 받지 않고, 더 높은 세대는 받는다', async () => {
    const session = await loadSession()
    session.adoptToken(tokenOf('token-a', 1))
    session.reportUnauthorized('TOKEN_EXPIRED', 1)
    expect(postToApp).toHaveBeenCalledWith('auth.unauthorized', { code: 'TOKEN_EXPIRED', gen: 1 })

    session.adoptToken(tokenOf('token-a', 1))
    await expect(session.getToken()).rejects.toThrow('SESSION_ENDED')

    session.adoptToken(tokenOf('token-c', 3))
    await expect(session.getToken()).resolves.toBe('token-c')
  })

  it('이전 세대의 401은 무시하고 앱에 알리지 않는다', async () => {
    const session = await loadSession()
    session.adoptToken(tokenOf('token-b', 2))
    session.reportUnauthorized('TOKEN_EXPIRED', 1)
    expect(postToApp).not.toHaveBeenCalled()
    await expect(session.getToken()).resolves.toBe('token-b')
  })
})
