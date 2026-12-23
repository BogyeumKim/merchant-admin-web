import type { ComponentProps } from 'react'
import type { FluentIcon } from '@fluentui/react-icons/headless'

import { cn } from '@/shared/lib/utils'

/**
 * 아이콘 규격 한 곳(사용자 지시 2026-12-06).
 * - 도구·이동 아이콘(뒤로·닫기·화살표·검색·알림 등): 무채색(글자색을 따른다), 24px, Fluent `24Regular`(앱과 같은 세트). 체크만 `24Filled`(굵은 획).
 *   `@fluentui/react-icons/headless/svg/<이름>`에서만 가져온다: 기본 경로는 실행 중에 `<style>`을 넣어 CSP에 막힌다(ESLint로도 막음).
 *   누르는 아이콘은 `Button size="icon"`(44px 원형) 안에 둬 터치 영역 44를 지킨다.
 * - 글자 줄에 붙는 작은 도구 아이콘("13:07 기준 ↻")은 `size="sm"`(18, 앱 새로고침 아이콘과 같다). 24는 14px 글자 옆에서 두 배로 보인다.
 * - 콘텐츠·메뉴는 `IconBadge`(그림 아이콘)로 그린다. 파랑은 쓰지 않는다.
 * 기본(24)은 px라 글자 크기를 따르지 않는다(2026-12-07 기기 점검): 머리 버튼·행 끝 화살표가 글자보다 먼저 자리를 먹지 않게.
 * `sm`만 글자와 함께 1.5배까지 커진다(`size-icon-*`, index.css). 누르는 영역 44는 그대로다.
 */
const SIZE_CLASS = {
  default: 'size-6',
  sm: 'size-icon-18',
} as const

type ToolIconProps = Omit<ComponentProps<'svg'>, 'ref'> & {
  icon: FluentIcon
  size?: keyof typeof SIZE_CLASS
}

/** 도구·이동 아이콘. 장식이라 스크린리더에서 숨긴다(이름은 감싸는 버튼의 `aria-label`이 전한다). */
export function ToolIcon({ icon: Icon, size = 'default', className, ...props }: ToolIconProps) {
  return <Icon aria-hidden className={cn('shrink-0', SIZE_CLASS[size], className)} data-slot="tool-icon" {...props} />
}
