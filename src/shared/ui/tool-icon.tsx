import type { LucideIcon, LucideProps } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

/**
 * 아이콘 규격 한 곳(사용자 지시 2026-12-06).
 * - 도구·이동 아이콘(뒤로·닫기·화살표·검색·알림 등): 무채색(글자색을 따른다), 24px, 선 두께 2(lucide 기본, 끝·모서리 둥금).
 *   누르는 아이콘은 `Button size="icon"`(44px 원형) 안에 둬 터치 영역 44를 지킨다.
 * - 콘텐츠·메뉴 범주는 `IconBadge tone`(범주색 타일)으로 그린다. 파랑은 쓰지 않는다.
 * 크기는 rem(`size-6`)이라 큰 글씨에서 글자와 함께 커진다.
 */
const TOOL_ICON_STROKE_WIDTH = 2

type ToolIconProps = Omit<LucideProps, 'ref' | 'size' | 'strokeWidth'> & {
  icon: LucideIcon
}

/** 도구·이동 아이콘. 장식이라 스크린리더에서 숨긴다(이름은 감싸는 버튼의 `aria-label`이 전한다). */
export function ToolIcon({ icon: Icon, className, ...props }: ToolIconProps) {
  return (
    <Icon
      aria-hidden
      strokeWidth={TOOL_ICON_STROKE_WIDTH}
      className={cn('size-6 shrink-0', className)}
      data-slot="tool-icon"
      {...props}
    />
  )
}
