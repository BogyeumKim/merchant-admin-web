import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib/utils'

import { Card } from './card'

/**
 * 탭 루트의 대표 카드(앱 홈 대표 카드와 같은 그러데이션). 한 화면에 하나만 두고, 색을 가득 채운 면은 이 카드뿐이다.
 * 안쪽 부품은 그대로 쓴다: 색 토큰을 흰색 계열로 바꿔 주는 `hero-surface`(index.css)가 맡는다.
 */
export function HeroCard({ className, ...props }: ComponentProps<typeof Card>) {
  return <Card className={cn('hero-surface', className)} {...props} />
}
