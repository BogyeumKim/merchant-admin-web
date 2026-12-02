import { tabOfPath, tabRootPath } from '@/entities/menu'
import { applyScopeFromApp, clearScope } from '@/entities/merchant'
import { cancelSessionActivity } from '@/shared/api'
import { adoptToken, clearSession, onSessionEnd } from '@/shared/auth'
import { onAppMessage, startBridge } from '@/shared/bridge'
import { currentPath, goBackAndWait, historyIndex } from '@/shared/lib/history'
import { reportError } from '@/shared/lib/report-error'
import { getPrefs, type Prefs, subscribePrefs, updatePrefs } from '@/shared/model/prefs-store'

import { dropPendingNavOpen, receiveNavOpen } from './nav-open'
import { queryClient } from './query-client'
import { getRouter } from './router'

/** 이 배율부터 큰 글씨로 본다(iOS 접근성 크기·Android 큰 글꼴. 1.3 = 본문 17pt가 22pt 이상). */
const LARGE_TEXT_SCALE = 1.3

/** 표시 설정을 <html>에 반영한다. 색은 CSS가 `data-theme`/`prefers-color-scheme`으로 고른다. */
function applyToDocument(prefs: Prefs) {
  const root = document.documentElement
  root.lang = prefs.locale
  if (prefs.colorScheme) root.dataset.theme = prefs.colorScheme
  else delete root.dataset.theme
  // rem 기준이라 루트 크기만 바꾸면 전체가 커진다. 1이면 브라우저 기본(사용자 설정)을 그대로 둔다.
  root.style.fontSize = prefs.fontScale === 1 ? '' : `${prefs.fontScale * 100}%`
  // 큰 글씨 상태 하나(`large-text:` variant). 폭과 무관하게 글자 크기로만 정해야 하는 배치가 이 값 하나를 본다.
  if (prefs.fontScale >= LARGE_TEXT_SCALE) root.dataset.textSize = 'large'
  else delete root.dataset.textSize
}

/** 지금 값(URL 쿼리 초기값 포함)을 바로 한 번 반영하고, 이후 변경을 따라간다. */
function applyPrefsToDocument() {
  applyToDocument(getPrefs())
  subscribePrefs(applyToDocument)
}

/**
 * 히스토리를 탭 루트(맨 아래 항목)까지 되감고 주소를 탭 루트로 맞춘다. 로그아웃 뒤 다음 로그인은 늘 탭 루트에서 새로 시작한다.
 * 되감은 앞쪽 항목(상세 화면 주소·history state)은 남지만 다음 사용자에게 닿지 않는다: 앱은 로그아웃하면 탭 WebView를
 * 탭 네비게이터째 내리고(다음 로그인은 back-forward 목록이 빈 새 WebView), iOS 앞으로 가기 스와이프도 그 WebView와 함께 사라진다.
 * 같은 WebView가 살아 있는 동안에도 다음 이동이 앞쪽 항목을 덮어쓴다.
 * 라우터는 화면(RouterProvider)이 내려가 있어도 주소 변화를 따라가므로 다시 그릴 때 탭 루트를 그린다.
 */
async function rewindToTabRoot() {
  const tab = tabOfPath(window.location.pathname)
  if (!tab) return
  const router = getRouter()
  const index = historyIndex()
  if (index > 0) await goBackAndWait((delta) => router.navigate(delta), index)
  const root = tabRootPath(tab)
  if (currentPath() !== root) await router.navigate(root, { replace: true })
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
        // 세션 UI 상태를 모두 여기 한 곳에서 지운다(다음 사용자에게 이어지지 않게, 화면마다 리셋을 두지 않는다).
        // - 토큰과 TanStack Query 캐시: clearSession → onSessionEnd(아래)
        // - 고른 범위(메모리 store): clearScope
        // - 계정마다 다른 표시 값(생체 인증 상태): biometric을 null로. 숨김·테마·언어는 기기 설정이라 둔다
        // - 화면 안 상태(입력값·검색어·열린 시트): 세션이 끝나면 AuthGate가 라우터째 내려 함께 사라진다
        // - 주소·기록에 남는 상태(목록 조건 쿼리, 결제 요청에서 고른 가맹점의 history state): 탭 루트로 되감는다
        clearSession()
        clearScope()
        updatePrefs({ biometric: null })
        dropPendingNavOpen()
        void rewindToTabRoot()
        break
      case 'nav.open':
        // 경로는 로그에 남기지 않는다. 검증·실행은 nav-open(라우터 준비 전이면 마지막 하나만 보관).
        receiveNavOpen(message.payload.path)
        break
      case 'scope':
        applyScopeFromApp(message.payload.path)
        break
      case 'prefs': {
        // 생략된 선택 필드는 이전 값을 그대로 둔다(앱은 바뀐 값만 다시 보낼 수 있고, 이전 앱은 아예 보내지 않는다).
        const { hideAmounts, fontScale, colorScheme, locale, biometric } = message.payload
        updatePrefs({
          hideAmounts,
          ...(fontScale !== undefined && { fontScale }),
          ...(colorScheme !== undefined && { colorScheme }),
          ...(locale !== undefined && { locale }),
          ...(biometric !== undefined && { biometric }),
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
