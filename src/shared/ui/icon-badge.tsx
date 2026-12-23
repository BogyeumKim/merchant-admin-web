import type { FluentIcon } from '@fluentui/react-icons/headless'

import { cn } from '@/shared/lib/utils'

/** 그림 아이콘 주소(`color-icons`). 단색 글리프는 "전체 가맹점" 줄과 로그아웃만 쓴다(사용자 결정 2026-12-23, 예전 시안 `/preview` 제외). */
export type BadgeIcon = string | FluentIcon

/** md: 목록 줄(40) / lg: 메뉴 칸·상세 머리(48). */
const SIZE_CLASS = {
  md: { tile: 'size-10 rounded-md', icon: 'size-6' },
  lg: { tile: 'size-12 rounded-lg', icon: 'size-7' },
} as const

/**
 * 무채색 타일(둥근 사각) 위의 아이콘. 거의 모두 여러 색 그림이다.
 * 크기는 px라 큰 글씨에서도 그대로다(`ToolIcon`과 같은 규칙). 장식이므로 스크린리더에서 숨긴다(뜻은 옆의 제목·배지가 전한다).
 * - muted(막힌 메뉴): 그림의 색을 빼고 흐리게(색이 남으면 쓸 수 있어 보인다).
 * 넓은 창에서 선택한 행(`aria-current="page"`)과 고른 토글 줄(`data-state="on"`, 알림 분류 팝오버)은 바탕이 muted라 타일이 사라지므로
 * 그 안에서는 카드 바탕으로 바꿔 타일을 남긴다.
 */
export function IconBadge({
  icon: Icon,
  muted = false,
  size = 'md',
}: {
  icon: BadgeIcon
  muted?: boolean
  size?: keyof typeof SIZE_CLASS
}) {
  const { tile, icon } = SIZE_CLASS[size]
  return (
    <span
      aria-hidden
      className={cn(
        'inline-grid shrink-0 place-items-center bg-secondary in-[[aria-current=page]]:bg-card in-[[data-state=on]]:bg-card',
        tile,
      )}
      data-slot="icon-badge"
    >
      {typeof Icon === 'string' ? (
        // 길게 눌러도 그림 저장 메뉴가 뜨지 않고 줄 전체가 눌리게 한다.
        <img src={Icon} alt="" className={cn('pointer-events-none', icon, muted && 'opacity-50 grayscale')} />
      ) : (
        <Icon className={cn(icon, 'text-muted-foreground', muted && 'opacity-50')} />
      )}
    </span>
  )
}
