import { useEffect, useState } from 'react'

/** 주소창·툴바 높이 변화 같은 작은 흔들림은 "WebView가 줄었다"로 보지 않는다(키보드는 이보다 훨씬 크다). */
const RESIZE_TOLERANCE_PX = 80

const isEditing = () => {
  const el = document.activeElement
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
}

/**
 * 화면 키보드가 가린 아래쪽 높이(px). 보정이 필요한지는 여기 한 곳에서 플랫폼 감지 없이 판단한다.
 * - iOS WKWebView: 키보드가 올라와도 레이아웃 뷰포트(`innerHeight`)는 그대로이고 visualViewport만 줄어 `sticky bottom-0`
 *   버튼이 키보드 뒤로 숨는다 → 그 차이만큼 올린다.
 * - Android 앱(adjustResize): WebView 자체가 줄어 `innerHeight`가 함께 준다. 레이아웃이 이미 키보드 위로 올라왔으므로
 *   보정하지 않는다(올리면 두 번 올라간다). 줄어든 WebView 안에서 visualViewport가 더 작게 잡히는 경우(키보드 inset을
 *   visualViewport에도 반영하는 WebView)에도 같다.
 * 그래서 "키보드가 없을 때의 `innerHeight`보다 지금 `innerHeight`가 줄었으면 → 이미 줄어든 것(보정 0)"으로 나눈다.
 * 기준 높이는 지금 폭에서 본 가장 큰 `innerHeight`다. 핀치 확대(scale > 1)도 visualViewport를 줄이므로
 * 입력칸에 포커스가 있고 확대하지 않았을 때만 키보드로 본다.
 * 보통은 직접 쓰지 않고 `<BottomActionBar liftAboveKeyboard>`로 쓴다.
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0)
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
      setInset(
        isEditing() && !resized && viewport.scale <= 1.01
          ? Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
          : 0,
      )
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
  return inset
}
