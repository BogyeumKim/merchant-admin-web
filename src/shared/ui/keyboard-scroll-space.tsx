import { useRef } from 'react'

import { useKeepFocusedFieldVisible } from '@/shared/lib/use-keep-focused-field-visible'
import { useKeyboardInset } from '@/shared/lib/use-keyboard-inset'

/**
 * 하단 고정 바가 없는 긴 입력 폼(버튼이 내용 끝 흐름에 있는 화면)의 키보드 대응. 폼의 마지막 자식으로 둔다.
 * - 포커스한 칸(이 요소의 부모 안)이 키보드 위 보이는 영역 안에 있게 문서를 스크롤한다(`useKeepFocusedFieldVisible`).
 * - iOS가 WebView를 줄이지 않고 키보드로 덮기만 하면 문서 높이가 그대로라 아래 칸까지 스크롤할 길이가 모자라므로,
 *   덮인 높이(`covered`, 스크롤 위치와 무관)만큼 빈 자리를 둔다. 키보드가 닫히면 자리도 없어진다.
 * 하단 고정 바가 있는 화면은 `<BottomActionBar liftAboveKeyboard>`가 같은 일을 하므로 이것을 두지 않는다.
 */
export function KeyboardScrollSpace() {
  const { keyboardOpen, lift, covered } = useKeyboardInset()
  const ref = useRef<HTMLDivElement>(null)
  useKeepFocusedFieldVisible(keyboardOpen, (field) => {
    const viewport = window.visualViewport
    if (!viewport || !ref.current?.parentElement?.contains(field)) return null
    // 레이아웃 좌표에서 보이는 영역: 아래 끝은 키보드 위(innerHeight − lift), 위 끝은 거기서 보이는 높이만큼 위.
    const visibleBottom = window.innerHeight - lift
    return { top: visibleBottom - viewport.height, bottom: visibleBottom, scrollBy: (dy) => window.scrollBy(0, dy) }
  })
  return <div ref={ref} aria-hidden style={keyboardOpen && covered > 0 ? { height: covered } : undefined} />
}
