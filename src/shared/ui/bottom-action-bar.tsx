import { type ReactNode, type RefObject, useEffect, useRef } from 'react'

/**
 * 바 위로 내용이 스크롤되어 지나갈 때 바 위 끝에서 흐려지는 높이(px). 바는 단색(canvas) 면이라 이 띠가 없으면
 * 카드가 바 위 끝에서 칼로 자른 듯 끊겨 버튼만 떠 보인다(토스·당근 하단 CTA와 같은 짧은 페이드).
 * 포커스·스크롤로 맞춘 칸이 멈출 때도 이 띠는 가려진 자리로 센다.
 */
const FADE_PX = 24
/** 스크롤로 맞춘 칸과 페이드 사이 여유(`useKeepFocusedFieldVisible`의 여유와 같다). */
const FIELD_GAP_PX = 16

/**
 * 단색 바 + 위쪽 페이드(`before:`, 누름은 통과). 위아래 여백 12: 앱의 보이는 영역이 탭 바(또는 키보드) 위에서 끝나므로
 * 버튼과 탭 바 사이가 늘 12px이다. safe area(홈 인디케이터·탭 바) 여백은 앱이 맡는다(index.html viewport 주석):
 * 웹이 `env(safe-area-inset-bottom)`을 더하면 iOS에서 끝까지 스크롤했을 때 앱 스크롤 인셋과 겹쳐 바가 탭 바 높이만큼 떴다.
 */
const BAR_CLASS =
  'sticky bottom-0 z-10 mt-auto flex flex-col gap-2 bg-background px-gutter py-3 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-linear-to-t before:from-background before:to-transparent'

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

/**
 * 화면 아래 고정 주 버튼 자리(`<Button size="lg" className="w-full">`). `Page`의 마지막 자식으로 둔다.
 * `fixed`가 아닌 `sticky`라 내용이 짧으면 화면 맨 아래, 길면 스크롤해도 아래에 붙는다. 문서 흐름 안에 있어
 * 끝까지 스크롤하면 마지막 내용이 바 위로 올라온다(`PageContent` 아래 여백 32 > 페이드 24).
 * 짧은 결과·완료 화면에만 쓴다. 아래로 긴 입력 폼은 주 버튼을 내용 끝 흐름에 두고 키보드 대응은 `KeyboardScrollSpace`라
 * 이 바는 키보드를 지켜보지 않는다.
 */
export function BottomActionBar({ children }: { children: ReactNode }) {
  const barRef = useRef<HTMLDivElement>(null)
  useCoveredHeightAsScrollPadding(barRef)
  return (
    <div ref={barRef} data-slot="bottom-action-bar" className={BAR_CLASS}>
      {children}
    </div>
  )
}
