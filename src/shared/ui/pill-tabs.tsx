import type { ComponentProps } from 'react'

import { cn } from '@/shared/lib/utils'
import { TabsList, TabsTrigger } from '@/shared/ui/tabs'

/**
 * 시트 안 단계 탭(shadcn Tabs)을 회색 알약 줄 + 선택 탭 ink 채움으로(필터 칩과 같은 중립 강조: 라이트·다크 모두 바탕과 3:1 이상).
 * 받은 원본(tabs.tsx)은 고치지 않고 여기 className으로 덮는다(정산 탭 `LineTabs`와 같은 방식).
 * - 글자는 꺾지 않는다(nowrap). 칸이 모자라면(큰 글씨·좁은 폰) 탭 줄 안에서만 가로로 스크롤된다(페이지 가로 스크롤 없음).
 *   넘칠 때 첫 탭이 잘리지 않게 왼쪽부터 놓는다(원본의 가운데 정렬을 푼다). 넉넉하면 남는 폭을 나눠 줄을 채운다.
 * - 방향키·Home·End·로빙 탭 순서는 Radix가 맡는다. 44px 이상(min-h-11), 높이 고정 없음.
 */
const LIST_CLASS =
  'flex w-full items-stretch justify-start gap-1 overflow-x-auto rounded-full bg-secondary p-1 [scrollbar-width:none] group-data-horizontal/tabs:h-auto'
const TRIGGER_CLASS = cn(
  'h-auto min-h-11 flex-1 shrink-0 rounded-full border-0 px-4 py-0 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground dark:text-muted-foreground dark:hover:text-foreground',
  'data-active:bg-ink data-active:text-card group-data-[variant=default]/tabs-list:data-active:shadow-none data-active:hover:text-card dark:data-active:bg-ink dark:data-active:text-card',
)

export function PillTabsList({ className, ...props }: Omit<ComponentProps<typeof TabsList>, 'variant'>) {
  return <TabsList className={cn(LIST_CLASS, className)} {...props} />
}

export function PillTabsTrigger({ className, ...props }: ComponentProps<typeof TabsTrigger>) {
  return <TabsTrigger className={cn(TRIGGER_CLASS, className)} {...props} />
}
