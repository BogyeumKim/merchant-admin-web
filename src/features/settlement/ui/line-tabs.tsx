import { useRef, type ComponentProps } from 'react'

import { SCROLL_EDGE_FADE_CLASS, useScrollEdges } from '@/shared/lib/use-scroll-edges'
import { cn } from '@/shared/lib/utils'
import { TabsList, TabsTrigger } from '@/shared/ui/tabs'

/**
 * 정산 탭 화면의 상태 탭(shadcn Tabs line)을 토스 소비 화면 탭처럼: 글자 탭 + 아래 밑줄. 받은 원본(tabs.tsx)은 고치지 않고 여기 className으로 덮는다.
 * - 글자는 꺾지 않는다(nowrap). 칸이 모자라면(큰 글씨·좁은 폰) 탭 줄이 가로로 스크롤된다. 넉넉하면 남는 폭을 나눠 줄을 채운다
 *   (`flex-[1_0_auto]`: 늘어나기만 하고 글자 폭보다 줄지 않는다). 큰 글씨용 분기를 따로 두지 않는다.
 * - 탭은 줄 높이만큼 늘이고(items-stretch, 원본의 `h-[calc(100%-1px)]`·가운데 정렬을 풀어) 밑줄을 모든 탭에서 같은 높이(맨 아래)에 둔다.
 *   넘치면 가려진 쪽 끝을 흐리게 한다(`SCROLL_EDGE_FADE_CLASS`, 필터 칩 줄과 같은 단서).
 *   가로 스크롤 상자는 테두리 밖을 잘라내므로 구분선은 테두리 대신 안쪽 그림자 1px로 그리고 밑줄(2px)이 그 위에 겹친다.
 * - 44px 이상(min-h-11), 높이 고정 없음.
 */
const LIST_CLASS =
  'w-full items-stretch justify-start gap-0 overflow-x-auto p-0 shadow-[inset_0_-1px_0_var(--color-separator)] [scrollbar-width:none] group-data-horizontal/tabs:h-auto'
const TRIGGER_CLASS =
  'h-auto min-h-11 flex-[1_0_auto] px-3 py-2 text-base whitespace-nowrap data-active:font-semibold group-data-horizontal/tabs:after:bottom-0'

export function LineTabsList({ className, ...props }: Omit<ComponentProps<typeof TabsList>, 'variant' | 'ref'>) {
  const ref = useRef<HTMLDivElement>(null)
  const { start, end } = useScrollEdges(ref)
  return (
    <TabsList
      ref={ref}
      variant="line"
      data-fade-start={start || undefined}
      data-fade-end={end || undefined}
      className={cn(LIST_CLASS, SCROLL_EDGE_FADE_CLASS, className)}
      {...props}
    />
  )
}

export function LineTabsTrigger({ className, ...props }: ComponentProps<typeof TabsTrigger>) {
  return <TabsTrigger className={cn(TRIGGER_CLASS, className)} {...props} />
}
