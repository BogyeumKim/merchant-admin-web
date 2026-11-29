import { useEffect, useState } from 'react'

const isEditing = () => {
  const el = document.activeElement
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
}

/**
 * 화면 키보드가 가린 아래쪽 높이(px). iOS WKWebView는 키보드가 올라와도 레이아웃 뷰포트가 줄지 않아 `sticky bottom-0`
 * 버튼이 키보드 뒤로 숨는다. visualViewport와의 차이만큼 버튼을 올린다. Android(adjustResize)는 뷰포트가 줄어 0이다.
 * 핀치 확대(scale > 1)도 visualViewport를 줄이므로, 입력칸에 포커스가 있고 확대하지 않았을 때만 키보드로 본다.
 * 보통은 직접 쓰지 않고 `<BottomActionBar liftAboveKeyboard>`로 쓴다.
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const update = () =>
      setInset(
        isEditing() && viewport.scale <= 1.01
          ? Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
          : 0,
      )
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', update)
    }
  }, [])
  return inset
}
