import type { LucideIcon } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

/**
 * 행 맨 앞의 원형 아이콘 배지: tonal 원 + 짙은 회색(ink) 글리프. 빨간색을 쓰지 않는다(앱 홈 IconBadge).
 * 장식이므로 스크린리더에서 숨긴다(뜻은 옆의 제목이 전한다).
 * 넓은 창에서 선택한 행(`aria-current="page"`)은 바탕이 배지와 같은 muted라 원이 사라지므로, 그 안에서는 카드 바탕으로 바꿔 원을 남긴다.
 */
export function IconBadge({ icon: Icon, muted = false }: { icon: LucideIcon; muted?: boolean }) {
  return (
    <span
      aria-hidden
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary in-[[aria-current=page]]:bg-card"
      data-slot="icon-badge"
    >
      <Icon className={cn('size-5', muted ? 'text-muted-foreground' : 'text-ink')} strokeWidth={1.75} />
    </span>
  )
}
