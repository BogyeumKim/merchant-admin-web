import type { LucideIcon, LucideProps } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

/**
 * 아이콘 규격 한 곳(사용자 지시 2026-12-06).
 * - 도구·이동 아이콘(뒤로·닫기·화살표·검색·알림 등): 무채색(글자색을 따른다), 24px, 선 두께 2(lucide 기본, 끝·모서리 둥금).
 *   누르는 아이콘은 `Button size="icon"`(44px 원형) 안에 둬 터치 영역 44를 지킨다.
 * - 글자 줄에 붙는 작은 도구 아이콘("13:07 기준 ↻")은 `size="sm"`(18, 앱 새로고침 아이콘과 같다). 24는 14px 글자 옆에서 두 배로 보인다.
 * - 콘텐츠·메뉴 범주는 `IconBadge tone`(범주색 타일)으로 그린다. 파랑은 쓰지 않는다.
 * 크기는 px이다(글자 크기를 따르지 않음, 2026-12-07 기기 점검): rem이면 글씨 200%에서 아이콘이 48이 돼 글자보다 먼저 자리를 먹는다.
 * iOS·Android도 큰 글씨에서 글자만 키우고 아이콘·터치 영역은 그대로 둔다.
 */
const TOOL_ICON_STROKE_WIDTH = 2

const SIZE_CLASS = {
  default: 'size-[24px]',
  sm: 'size-[18px]',
} as const

type ToolIconProps = Omit<LucideProps, 'ref' | 'size' | 'strokeWidth'> & {
  icon: LucideIcon
  size?: keyof typeof SIZE_CLASS
}

/** 도구·이동 아이콘. 장식이라 스크린리더에서 숨긴다(이름은 감싸는 버튼의 `aria-label`이 전한다). */
export function ToolIcon({ icon: Icon, size = 'default', className, ...props }: ToolIconProps) {
  return (
    <Icon
      aria-hidden
      strokeWidth={TOOL_ICON_STROKE_WIDTH}
      className={cn('shrink-0', SIZE_CLASS[size], className)}
      data-slot="tool-icon"
      {...props}
    />
  )
}
