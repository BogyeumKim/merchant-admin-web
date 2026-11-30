import { type ReactNode, useRef } from 'react'

import { useKeepFocusedFieldVisible } from '@/shared/lib/use-keep-focused-field-visible'
import { useKeyboardInset } from '@/shared/lib/use-keyboard-inset'

const BAR_BASE_CLASS = 'sticky bottom-0 z-10 mt-auto flex flex-col gap-2 bg-background px-gutter pt-3'
/** 평소: 홈 인디케이터만큼 아래 여백을 더한다. */
const BAR_CLASS = `${BAR_BASE_CLASS} pb-[max(1rem,env(safe-area-inset-bottom))]`
/**
 * 키보드가 떠 있을 때: 홈 인디케이터는 키보드 뒤에 있으므로 safe-area를 더하지 않고 위 여백(pt-3)과 맞춘다.
 * 더하면 버튼과 키보드 사이가 safe-area만큼 벌어진다(iOS 실기기에서 확인).
 */
const BAR_ON_KEYBOARD_CLASS = `${BAR_BASE_CLASS} pb-3`

type BottomActionBarProps = {
  children: ReactNode
  /**
   * 입력 폼 화면이면 켠다: iOS처럼 키보드가 화면을 덮기만 하면 키보드 바로 위로 올라간다(`useKeyboardInset`).
   * WebView가 줄어드는 경우(Android adjustResize, iOS 실기기)는 이미 키보드 위에 있으므로 safe-area 여백만 빼고,
   * iOS 입력 액세서리 바에 덮이는 만큼만 올린다(판단은 `useKeyboardInset` 한 곳).
   */
  liftAboveKeyboard?: boolean
}

/**
 * 화면 아래 고정 주 버튼 자리(`<Button size="lg" className="w-full">`). `Page`의 마지막 자식으로 둔다.
 * `fixed`가 아닌 `sticky`라 내용이 짧으면 화면 맨 아래, 길면 스크롤해도 아래에 붙고, 내용을 가리지 않는다(여백 계산 불필요).
 * 홈 인디케이터만큼 아래 여백을 더한다(앱 WebView에서도 safe-area는 0이 아니다). 이 바가 있는 화면에서는
 * `Page`가 아래 여백을 더하지 않는다(`data-slot`으로 알아본다, 이중 여백 방지).
 */
export function BottomActionBar({ children, liftAboveKeyboard = false }: BottomActionBarProps) {
  return liftAboveKeyboard ? (
    <KeyboardAwareBar>{children}</KeyboardAwareBar>
  ) : (
    <div data-slot="bottom-action-bar" className={BAR_CLASS}>
      {children}
    </div>
  )
}

/**
 * 키보드를 지켜보는 쪽만 visualViewport를 구독한다(폼이 아닌 화면은 구독하지 않게 컴포넌트를 나눴다).
 * 키보드가 열리면 WebView가 줄었든(Android, iOS 실기기) 덮였든 safe-area 여백을 빼고, 보이는 영역 밖으로 나간 만큼
 * (`lift`: 키보드나 iOS 입력 액세서리 바에 덮인 높이) 올린다.
 * 키보드가 덮은 높이(`covered`)는 아래 margin으로 둔다: iOS가 WebView를 줄이지 않고 키보드로 덮기만 하면 문서 높이는
 * 그대로라 맨 아래 칸까지 스크롤할 길이가 모자란다(실측: 최대 scrollY 237, 휴대폰칸이 키보드 뒤에 남음).
 * margin은 스크롤 위치와 무관한 `covered`로 둔다. 스크롤마다 바뀌는 `lift`를 쓰면 문서 높이가 스크롤 중에 바뀐다.
 */
function KeyboardAwareBar({ children }: { children: ReactNode }) {
  const { keyboardOpen, lift, covered } = useKeyboardInset()
  const barRef = useRef<HTMLDivElement>(null)
  // 포커스한 칸이 보이는 영역 안, 들어 올린 하단 바 위에 있게 문서(window)를 스크롤한다.
  // 시트 등 바깥(고정 위치) 입력칸은 문서를 스크롤해도 움직이지 않으므로 이 화면의 칸만 맞춘다.
  useKeepFocusedFieldVisible(keyboardOpen, (field) => {
    const bar = barRef.current
    const viewport = window.visualViewport
    if (!viewport || !bar?.parentElement?.contains(field)) return null
    // 레이아웃 좌표에서 보이는 영역: 아래 끝은 바가 붙는 자리(innerHeight − lift), 위 끝은 거기서 보이는 높이만큼 위.
    // offsetTop은 WebView가 줄어든 iOS에서 어긋나므로 쓰지 않는다(`useKeyboardInset`).
    const visibleBottom = window.innerHeight - lift
    return {
      top: visibleBottom - viewport.height,
      bottom: Math.min(bar.getBoundingClientRect().top, visibleBottom),
      scrollBy: (dy) => window.scrollBy(0, dy),
    }
  })
  return keyboardOpen ? (
    <div
      ref={barRef}
      data-slot="bottom-action-bar"
      className={BAR_ON_KEYBOARD_CLASS}
      style={covered > 0 ? { bottom: lift, marginBottom: covered } : undefined}
    >
      {children}
    </div>
  ) : (
    <div data-slot="bottom-action-bar" className={BAR_CLASS}>
      {children}
    </div>
  )
}
