import { applyScopeFromApp, clearScope } from '@/entities/merchant'
import { cancelSessionActivity } from '@/shared/api'
import { adoptToken, clearSession, onSessionEnd } from '@/shared/auth'
import { onAppMessage, startBridge } from '@/shared/bridge'
import { reportError } from '@/shared/lib/report-error'
import { getPrefs, type Prefs, subscribePrefs, updatePrefs } from '@/shared/model/prefs-store'

import { dropPendingNavOpen, receiveNavOpen } from './nav-open'
import { queryClient } from './query-client'

/** 표시 설정을 <html>에 반영한다. 색은 CSS가 `data-theme`/`prefers-color-scheme`으로 고른다. */
function applyToDocument(prefs: Prefs) {
  const root = document.documentElement
  root.lang = prefs.locale
  if (prefs.colorScheme) root.dataset.theme = prefs.colorScheme
  else delete root.dataset.theme
  // rem 기준이라 루트 크기만 바꾸면 전체가 커진다. 1이면 브라우저 기본(사용자 설정)을 그대로 둔다.
  root.style.fontSize = prefs.fontScale === 1 ? '' : `${prefs.fontScale * 100}%`
}

/** 지금 값(URL 쿼리 초기값 포함)을 바로 한 번 반영하고, 이후 변경을 따라간다. */
function applyPrefsToDocument() {
  applyToDocument(getPrefs())
  subscribePrefs(applyToDocument)
}

/**
 * React보다 먼저 한 번 실행한다: 첫 `auth.token`을 놓치지 않도록 구독을 먼저 걸고 브리지를 시작한다.
 * 반환값으로 앱 안인지(또는 개발 mock인지) 알려준다.
 */
export async function bootstrap() {
  applyPrefsToDocument()

  onAppMessage((message) => {
    switch (message.type) {
      case 'auth.token':
        updatePrefs({ locale: message.payload.locale })
        adoptToken(message.payload)
        break
      case 'auth.cleared':
        clearSession()
        // 다음 사용자에게 이전 범위·보관한 화면 요청이 이어지지 않게 지운다.
        clearScope()
        dropPendingNavOpen()
        break
      case 'nav.open':
        // 경로는 로그에 남기지 않는다. 검증·실행은 nav-open(라우터 준비 전이면 마지막 하나만 보관).
        receiveNavOpen(message.payload.path)
        break
      case 'scope':
        applyScopeFromApp(message.payload.path)
        break
      case 'prefs': {
        const { hideAmounts, fontScale, colorScheme, locale } = message.payload
        updatePrefs({
          hideAmounts,
          ...(fontScale !== undefined && { fontScale }),
          ...(colorScheme !== undefined && { colorScheme }),
          ...(locale !== undefined && { locale }),
        })
        break
      }
      default:
        // nav.back, tab.reselect는 라우터 안(`use-bridge-navigation`)에서 처리한다(nav.open 실행도 그곳).
        break
    }
  })

  // 세션이 끝나면 진행 중 요청을 멈추고 캐시를 비운다(다음 사용자에게 이전 데이터가 보이지 않게).
  onSessionEnd(() => {
    cancelSessionActivity()
    void queryClient.cancelQueries()
    queryClient.clear()
  })

  window.addEventListener('error', () => reportError('UNHANDLED_ERROR'))
  window.addEventListener('unhandledrejection', () => reportError('UNHANDLED_REJECTION'))

  return startBridge()
}
