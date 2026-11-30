import { useEffect, useState } from 'react'

/** 주소창·툴바 높이 변화 같은 작은 흔들림은 "WebView가 줄었다"로 보지 않는다(키보드는 이보다 훨씬 크다). */
const RESIZE_TOLERANCE_PX = 80

const isEditing = () => {
  const el = document.activeElement
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
}

export type KeyboardInset = {
  /** 화면 키보드가 떠 있다: 홈 인디케이터는 키보드 뒤에 있으므로 아래 safe-area 여백을 빼야 한다. */
  keyboardOpen: boolean
  /** `sticky bottom-0` 요소를 키보드 위로 올릴 px. WebView가 이미 줄어든 경우는 0. */
  lift: number
}

const CLOSED: KeyboardInset = { keyboardOpen: false, lift: 0 }

/**
 * 화면 키보드 상태. 플랫폼 감지 없이 여기 한 곳에서 판단한다.
 * - WebView가 줄어드는 경우(Android adjustResize, 일부 iOS WKWebView 실기기: `innerHeight`가 669→435처럼 준다):
 *   레이아웃이 이미 키보드 위로 올라왔으므로 올리지 않는다(`lift` 0, 올리면 두 번 올라간다). 이때 visualViewport 값은
 *   `offsetTop + height`가 `innerHeight`를 넘는 등 믿을 수 없어 쓰지 않는다. 키보드는 열려 있으므로 `keyboardOpen`.
 * - WebView는 그대로이고 visualViewport만 줄어드는 경우(iOS WKWebView 일반): `sticky bottom-0` 버튼이 키보드 뒤로
 *   숨으므로 그 차이만큼 올린다(`lift` = 차이, `keyboardOpen`).
 * "줄었다"는 지금 폭에서 본 가장 큰 `innerHeight`보다 지금 값이 작다는 뜻이다. 핀치 확대(scale > 1)도
 * visualViewport를 줄이므로 입력칸에 포커스가 있고 확대하지 않았을 때만 키보드로 본다.
 * 보통은 직접 쓰지 않고 `<BottomActionBar liftAboveKeyboard>`로 쓴다.
 */
export function useKeyboardInset(): KeyboardInset {
  const [state, setState] = useState(CLOSED)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    let fullHeight = window.innerHeight
    let width = window.innerWidth
    const update = () => {
      // 폭이 바뀌면(회전·폴더블 펼침) 기준을 새로 잡고, 아니면 지금까지 본 가장 큰 높이를 기준으로 둔다
      // (입력칸 사이를 옮길 때 잠깐 포커스가 빠져도 줄어든 높이를 기준으로 삼지 않게).
      if (window.innerWidth !== width || window.innerHeight > fullHeight) {
        width = window.innerWidth
        fullHeight = window.innerHeight
      }
      const resized = window.innerHeight < fullHeight - RESIZE_TOLERANCE_PX
      const lift = resized ? 0 : Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
      const next =
        isEditing() && viewport.scale <= 1.01 && (resized || lift > 0) ? { keyboardOpen: true, lift } : CLOSED
      // 스크롤마다 불리므로 값이 같으면 이전 객체를 그대로 둬 다시 그리지 않는다.
      setState((prev) => (prev.keyboardOpen === next.keyboardOpen && prev.lift === next.lift ? prev : next))
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', update)
    }
  }, [])
  return state
}
