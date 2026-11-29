import type { ReactNode } from 'react'

/**
 * 화면 아래 고정 주 버튼 자리(`<Button size="lg" className="w-full">`). `Page`의 마지막 자식으로 둔다.
 * `fixed`가 아닌 `sticky`라 내용이 짧으면 화면 맨 아래, 길면 스크롤해도 아래에 붙고, 내용을 가리지 않는다(여백 계산 불필요).
 * 앱 밖 단독 실행·전체 화면 WebView에서는 홈 인디케이터만큼 아래 여백을 더한다.
 */
export function BottomActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 mt-auto flex flex-col gap-2 bg-background px-gutter pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {children}
    </div>
  )
}
