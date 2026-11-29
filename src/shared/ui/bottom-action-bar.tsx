import type { ReactNode } from 'react'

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
   * Android(adjustResize)는 WebView가 줄어 이미 키보드 위에 있으므로 올리지 않는다(판단은 `useKeyboardInset` 한 곳).
   */
  liftAboveKeyboard?: boolean
}

/**
 * 화면 아래 고정 주 버튼 자리(`<Button size="lg" className="w-full">`). `Page`의 마지막 자식으로 둔다.
 * `fixed`가 아닌 `sticky`라 내용이 짧으면 화면 맨 아래, 길면 스크롤해도 아래에 붙고, 내용을 가리지 않는다(여백 계산 불필요).
 * 앱 밖 단독 실행·전체 화면 WebView에서는 홈 인디케이터만큼 아래 여백을 더한다.
 */
export function BottomActionBar({ children, liftAboveKeyboard = false }: BottomActionBarProps) {
  return liftAboveKeyboard ? (
    <KeyboardAwareBar>{children}</KeyboardAwareBar>
  ) : (
    <div className={BAR_CLASS}>{children}</div>
  )
}

/** 키보드를 지켜보는 쪽만 visualViewport를 구독한다(폼이 아닌 화면은 구독하지 않게 컴포넌트를 나눴다). */
function KeyboardAwareBar({ children }: { children: ReactNode }) {
  const inset = useKeyboardInset()
  return inset > 0 ? (
    <div className={BAR_ON_KEYBOARD_CLASS} style={{ bottom: inset }}>
      {children}
    </div>
  ) : (
    <div className={BAR_CLASS}>{children}</div>
  )
}
