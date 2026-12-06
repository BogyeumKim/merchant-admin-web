import { useEffect, useRef, useState, type ComponentProps, type RefObject } from 'react'

import { cn } from '@/shared/lib/utils'
import { TabsList, TabsTrigger } from '@/shared/ui/tabs'

/**
 * 정산 탭 화면의 상태 탭(shadcn Tabs line)을 토스 소비 화면 탭처럼: 글자 탭 + 아래 밑줄. 받은 원본(tabs.tsx)은 고치지 않고 여기 className으로 덮는다.
 * - 글자는 꺾지 않는다(nowrap). 칸이 모자라면(큰 글씨·좁은 폰) 탭 줄이 가로로 스크롤된다. 넉넉하면 남는 폭을 나눠 줄을 채운다
 *   (`flex-[1_0_auto]`: 늘어나기만 하고 글자 폭보다 줄지 않는다). 큰 글씨용 분기를 따로 두지 않는다.
 * - 탭은 줄 높이만큼 늘이고(items-stretch, 원본의 `h-[calc(100%-1px)]`·가운데 정렬을 풀어) 밑줄을 모든 탭에서 같은 높이(맨 아래)에 둔다.
 *   가로 스크롤 상자는 테두리 밖을 잘라내므로 구분선은 테두리 대신 안쪽 그림자 1px로 그리고 밑줄(2px)이 그 위에 겹친다.
 * - 44px 이상(min-h-11), 높이 고정 없음.
 */
const LIST_CLASS =
  'w-full items-stretch justify-start gap-0 overflow-x-auto p-0 shadow-[inset_0_-1px_0_var(--color-separator)] [scrollbar-width:none] group-data-horizontal/tabs:h-auto'
/**
 * 스크롤 단서(edge fade): 스크롤바를 숨겨 넘친 탭이 있다는 표시가 없었다. 가려진 쪽 끝 2rem만 투명 → 불투명 마스크를 둔다.
 * 어느 쪽이 가려졌는지는 `data-fade-start`·`data-fade-end`(아래 `useScrollEdges`)가 정하고, 넘치지 않으면 두 폭 모두 0이라 그대로 보인다.
 * 움직임이 아니므로 동작 줄이기 설정과 상관없이 같다. 키보드로 끝 탭에 초점이 가면 브라우저가 탭을 끝에 딱 붙여 스크롤해
 * 탭 글자와 포커스 링이 흐린 띠에 걸리므로, 같은 폭만큼 스크롤 여백(`scroll-px-8`)을 둬 띠 밖으로 꺼낸다.
 */
const FADE_CLASS =
  'scroll-px-8 [--fade-end:0rem] [--fade-start:0rem] [mask-image:linear-gradient(to_right,transparent,#000_var(--fade-start),#000_calc(100%-var(--fade-end)),transparent)] data-fade-end:[--fade-end:2rem] data-fade-start:[--fade-start:2rem]'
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
      className={cn(LIST_CLASS, FADE_CLASS, className)}
      {...props}
    />
  )
}

export function LineTabsTrigger({ className, ...props }: ComponentProps<typeof TabsTrigger>) {
  return <TabsTrigger className={cn(TRIGGER_CLASS, className)} {...props} />
}

/**
 * 가로 스크롤 상자의 앞·뒤에 가려진 내용이 있는지. 스크롤할 때와 상자·탭 크기가 바뀔 때(글자 크기·언어·창 폭) 다시 잰다.
 * 1px 여유는 소수점 픽셀 반올림 탓에 끝에 닿았는데도 덜 닿은 것으로 읽히는 것을 막는다. 화면은 왼쪽 → 오른쪽(ko·en)만 쓴다.
 */
function useScrollEdges(ref: RefObject<HTMLElement | null>) {
  const [edges, setEdges] = useState({ start: false, end: false })

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const start = element.scrollLeft > 1
      const end = element.scrollLeft + element.clientWidth < element.scrollWidth - 1
      setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
    }
    measure()
    element.addEventListener('scroll', measure, { passive: true })
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const child of element.children) observer.observe(child)
    return () => {
      element.removeEventListener('scroll', measure)
      observer.disconnect()
    }
  }, [ref])

  return edges
}
