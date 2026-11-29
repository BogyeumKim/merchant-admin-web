import { useEffect, useEffectEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { tabOfPath, tabRootPath, useCloseUnavailableSheet, useUnavailableSheet } from '@/entities/menu'
import { postToApp, useAppMessage } from '@/shared/bridge'
import { canGoBackInHistory, historyIndex } from '@/shared/lib/history'
import { releaseNavigationLock } from '@/shared/lib/navigation-lock'

import { registerNavOpenExecutor } from '../nav-open'

/** 히스토리를 n칸 되감고 브라우저가 옮겨 갈 때(popstate)까지 기다린다. 오지 않으면 1초 뒤 그냥 진행한다. */
function goBackAndWait(go: (delta: number) => unknown, steps: number): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener('popstate', done)
      window.clearTimeout(timer)
      resolve()
    }
    const timer = window.setTimeout(done, 1000)
    window.addEventListener('popstate', done)
    go(-steps)
  })
}

const currentPath = () => `${window.location.pathname}${window.location.search}`

/** `nav.open`을 하나씩 차례로 처리한다(되감기 중에 온 다음 요청이 끼어들지 않게). */
let navOpenQueue: Promise<void> = Promise.resolve()

/**
 * 앱 ↔ 웹 화면 이동 동기화.
 * - 웹 경로가 바뀔 때마다 `nav.state`를 보낸다(Android WebView는 pushState를 앱이 안정적으로 감지하지 못한다).
 * - `nav.back`: 열린 시트 → 웹 히스토리 순서로 닫는다. 더 갈 곳이 없으면 같은 `id`로 canGoBack=false를 답해 앱이 네이티브 뒤로가기를 한다.
 * - `tab.reselect`: 탭 루트면 맨 위로 스크롤, 아니면 탭 루트로 되돌린다.
 * - `nav.open`(검증은 `app/nav-open.ts`): 열린 시트를 닫고 연타 잠금을 푼 뒤 연다. 지금 경로와 같으면 replace,
 *   아니면 탭 루트까지 되감은 뒤 push한다(어디서 열었든 뒤로가기 한 번이면 탭 루트). 화면 안 시트는 화면이 다시 마운트되며
 *   닫힌다(`RootLayout`이 `location.key`로 화면을 새로 그린다). 요청은 하나씩 차례로 처리한다.
 */
export function useBridgeNavigation() {
  const location = useLocation()
  const navigate = useNavigate()
  const sheet = useUnavailableSheet()
  const closeSheet = useCloseUnavailableSheet()

  useEffect(() => {
    postToApp('nav.state', { path: location.pathname, canGoBack: canGoBackInHistory() })
  }, [location.pathname, location.key])

  const openFromApp = useEffectEvent(async (target: string) => {
    closeSheet()
    releaseNavigationLock()
    if (currentPath() === target) {
      await navigate(target, { replace: true })
      return
    }
    const tab = tabOfPath(target)
    if (!tab) return
    const root = tabRootPath(tab)
    const index = historyIndex()
    if (index > 0) await goBackAndWait((delta) => navigate(delta), index)
    // 맨 아래가 탭 루트가 아니면(드문 경우: 첫 주소 처리 전에 쌓인 히스토리) 루트로 바꾼다.
    if (currentPath() !== root) await navigate(root, { replace: true })
    if (target !== root) await navigate(target)
  })

  useEffect(
    () =>
      registerNavOpenExecutor((target) => {
        // 실패해도 로그를 남기지 않는다(경로가 실린다). 다음 요청은 계속 처리한다.
        navOpenQueue = navOpenQueue.then(() => openFromApp(target)).catch(() => undefined)
      }),
    [],
  )

  useAppMessage('nav.back', (message) => {
    if (sheet.isOpen) {
      closeSheet()
      return
    }
    if (canGoBackInHistory()) {
      void navigate(-1)
      return
    }
    postToApp('nav.state', { path: location.pathname, canGoBack: false }, message.id)
  })

  useAppMessage('tab.reselect', () => {
    if (sheet.isOpen) closeSheet()
    const tab = tabOfPath(location.pathname)
    const root = tab ? tabRootPath(tab) : null

    if (root === null || location.pathname === root) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
      return
    }
    // 히스토리를 쌓지 않고 처음 항목(탭 루트)으로 되감는다. 처음부터 상세로 열렸으면 루트로 교체한다.
    const index = historyIndex()
    if (index > 0) void navigate(-index)
    else void navigate(root, { replace: true })
  })
}
