import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { tabOfPath, tabRootPath, useCloseUnavailableSheet, useUnavailableSheet } from '@/entities/menu'
import { postToApp, useAppMessage } from '@/shared/bridge'
import { canGoBackInHistory, historyIndex } from '@/shared/lib/history'

/**
 * 앱 ↔ 웹 화면 이동 동기화.
 * - 웹 경로가 바뀔 때마다 `nav.state`를 보낸다(Android WebView는 pushState를 앱이 안정적으로 감지하지 못한다).
 * - `nav.back`: 열린 시트 → 웹 히스토리 순서로 닫는다. 더 갈 곳이 없으면 같은 `id`로 canGoBack=false를 답해 앱이 네이티브 뒤로가기를 한다.
 * - `tab.reselect`: 탭 루트면 맨 위로 스크롤, 아니면 탭 루트로 되돌린다.
 */
export function useBridgeNavigation() {
  const location = useLocation()
  const navigate = useNavigate()
  const sheet = useUnavailableSheet()
  const closeSheet = useCloseUnavailableSheet()

  useEffect(() => {
    postToApp('nav.state', { path: location.pathname, canGoBack: canGoBackInHistory() })
  }, [location.pathname, location.key])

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
