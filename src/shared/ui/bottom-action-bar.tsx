import { type ReactNode, type RefObject, useEffect, useRef } from 'react'

import { useKeepFocusedFieldVisible } from '@/shared/lib/use-keep-focused-field-visible'
import { useKeyboardInset } from '@/shared/lib/use-keyboard-inset'

/**
 * 바 위로 내용이 스크롤되어 지나갈 때 바 위 끝에서 흐려지는 높이(px). 바는 단색(canvas) 면이라 이 띠가 없으면
 * 카드가 바 위 끝에서 칼로 자른 듯 끊겨 버튼만 떠 보인다(토스·당근 하단 CTA와 같은 짧은 페이드).
 * 포커스한 칸을 맞출 때도 이 띠는 가려진 자리로 센다.
 */
const FADE_PX = 24
/** 스크롤로 맞춘 칸과 페이드 사이 여유(`useKeepFocusedFieldVisible`의 여유와 같다). */
const FIELD_GAP_PX = 16

/**
 * 단색 바 + 위쪽 페이드(`before:`, 누름은 통과). 위 여백 12, 아래 여백은 12와 safe-area 중 큰 값:
 * 앱에서는 WebView가 탭 바 위에서 끝나므로(Android 컨테이너 패딩) 버튼과 탭 바 사이가 12px이다.
 */
const BAR_BASE_CLASS =
  'sticky bottom-0 z-10 mt-auto flex flex-col gap-2 bg-background px-gutter pt-3 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-linear-to-t before:from-background before:to-transparent'
/** 평소: 홈 인디케이터가 있으면 그만큼, 없으면 12. 둘을 더하지 않는다(더하면 탭 바 위에 빈 띠가 생긴다). */
const BAR_CLASS = `${BAR_BASE_CLASS} pb-[max(12px,env(safe-area-inset-bottom))]`
/**
 * 키보드가 떠 있을 때: 홈 인디케이터는 키보드 뒤에 있으므로 safe-area를 더하지 않고 위 여백(pt-3)과 맞춘다.
 * 더하면 버튼과 키보드 사이가 safe-area만큼 벌어진다(iOS 실기기에서 확인).
 */
const BAR_ON_KEYBOARD_CLASS = `${BAR_BASE_CLASS} pb-3`

/**
 * 바가 가리는 높이(바 + 페이드 + 칸과의 여유 16)를 문서 스크롤 여백(`scroll-padding-bottom`, `index.css`)으로 알린다.
 * 그래서 포커스·`scrollIntoView`로 스크롤되는 칸이 바와 페이드 뒤에 멈추지 않는다(화면마다 `scroll-mb`를 두지 않는다).
 * 높이는 큰 글씨·버튼 두 개·오류 안내로 바뀌므로 재어서 둔다. 바가 사라지면 지운다.
 */
function useCoveredHeightAsScrollPadding(barRef: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => {
      root.style.setProperty('--bottom-action-bar-cover', `${Math.ceil(bar.offsetHeight) + FADE_PX + FIELD_GAP_PX}px`)
    })
    observer.observe(bar)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--bottom-action-bar-cover')
    }
  }, [barRef])
}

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
 * `fixed`가 아닌 `sticky`라 내용이 짧으면 화면 맨 아래, 길면 스크롤해도 아래에 붙는다. 문서 흐름 안에 있어
 * 끝까지 스크롤하면 마지막 내용이 바 위로 올라온다(`PageContent` 아래 여백 32 > 페이드 24).
 * 아래 여백은 12와 홈 인디케이터(safe-area) 중 큰 값이다(iOS 앱 WebView에서도 safe-area는 0이 아니다). 이 바가 있는 화면에서는
 * `Page`가 아래 여백을 더하지 않는다(`data-slot`으로 알아본다, 이중 여백 방지).
 */
export function BottomActionBar({ children, liftAboveKeyboard = false }: BottomActionBarProps) {
  return liftAboveKeyboard ? <KeyboardAwareBar>{children}</KeyboardAwareBar> : <StaticBar>{children}</StaticBar>
}

function StaticBar({ children }: { children: ReactNode }) {
  const barRef = useRef<HTMLDivElement>(null)
  useCoveredHeightAsScrollPadding(barRef)
  return (
    <div ref={barRef} data-slot="bottom-action-bar" className={BAR_CLASS}>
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
  useCoveredHeightAsScrollPadding(barRef)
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
      // 바 위 페이드도 가린 자리로 센다(칸 아래 도움말·오류 문구가 흐린 띠에 걸리지 않게).
      bottom: Math.min(bar.getBoundingClientRect().top - FADE_PX, visibleBottom),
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
    <div ref={barRef} data-slot="bottom-action-bar" className={BAR_CLASS}>
      {children}
    </div>
  )
}
