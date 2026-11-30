import { type ReactNode, type RefObject, useEffect, useRef } from 'react'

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

/** 포커스한 칸과 하단 바(또는 보이는 영역 위 끝) 사이에 남길 여유. */
const FOCUS_GAP_PX = 16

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
  const liftRef = useRef(lift)
  useEffect(() => {
    liftRef.current = lift
  }, [lift])
  useKeepFocusedFieldVisible(keyboardOpen, barRef, liftRef)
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

/**
 * 키보드가 열린 동안 포커스한 입력칸이 보이는 영역 안, 들어 올린 하단 바 위에 있게 한다.
 * iOS는 키보드를 띄울 때 WebView를 줄이기도(401, 381) 덮기만 하기도(678 그대로) 하고, 덮기만 한 회차에는
 * 포커스한 칸까지 스크롤하지 않아 칸이 키보드 뒤에 남는다(시뮬레이터 실측). `scrollIntoView`는 바를 모르므로 직접 잰다.
 * 사용자가 스크롤하는 중에 끌어당기지 않도록 키보드가 열린 순간·포커스 이동·보이는 영역 크기 변화·레이아웃 높이 변화
 * (window `resize`: 키보드가 열린 채 iOS가 줄였던 WebView를 되돌리면 칸이 바 뒤로 들어간다, 시뮬레이터 실측) 때만 맞춘다.
 * 스크롤 이벤트에는 하지 않는다(사용자가 칸을 화면 밖으로 보낸 건 그대로 둔다). 키보드 애니메이션 뒤 값이 자리 잡도록
 * 두 프레임 뒤에 잰다.
 */
function useKeepFocusedFieldVisible(
  keyboardOpen: boolean,
  barRef: RefObject<HTMLDivElement | null>,
  liftRef: RefObject<number>,
) {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!keyboardOpen || !viewport) return
    let frame = 0
    const reveal = () => {
      const bar = barRef.current
      const field = document.activeElement
      // 시트 등 바깥(고정 위치) 입력칸은 문서를 스크롤해도 움직이지 않으므로 이 화면의 칸만 맞춘다.
      if (!bar?.parentElement || !(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return
      if (!bar.parentElement.contains(field)) return
      // 레이아웃 좌표에서 보이는 영역: 아래 끝은 바가 붙는 자리(innerHeight − lift), 위 끝은 거기서 보이는 높이만큼 위.
      // offsetTop은 WebView가 줄어든 iOS에서 어긋나므로 쓰지 않는다(`useKeyboardInset`).
      const visibleBottom = window.innerHeight - liftRef.current
      const visibleTop = visibleBottom - viewport.height
      const limit = Math.min(bar.getBoundingClientRect().top, visibleBottom) - FOCUS_GAP_PX
      const rect = field.getBoundingClientRect()
      if (rect.bottom > limit) window.scrollBy(0, rect.bottom - limit)
      else if (rect.top < visibleTop + FOCUS_GAP_PX) window.scrollBy(0, rect.top - visibleTop - FOCUS_GAP_PX)
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(reveal)
      })
    }
    schedule()
    viewport.addEventListener('resize', schedule)
    window.addEventListener('resize', schedule)
    document.addEventListener('focusin', schedule)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', schedule)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('focusin', schedule)
    }
  }, [keyboardOpen, barRef, liftRef])
}
