import type { ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'

/** `done` 지난 일(채운 점) / `upcoming` 앞으로 올 일(빈 점) / `attention` 확인할 일(주의색 마름모). 모양이 달라 색만으로 나누지 않는다. */
export type TimelineState = 'done' | 'upcoming' | 'attention'

const MARK_CLASS: Record<TimelineState, string> = {
  done: 'rounded-full bg-chart-3',
  upcoming: 'rounded-full border-2 border-chart-1 bg-card',
  attention: 'rotate-45 rounded-[2px] bg-warning',
}

export type TimelineItem = {
  key: string
  title: ReactNode
  /** 제목 아래 회색 줄(시각 등) */
  description?: ReactNode
  /** 오른쪽 금액 */
  value?: ReactNode
  state: TimelineState
}

/** 진행 순서(위 → 아래). `Card`·`Section`의 기본 여백 안에 둔다. 점과 선은 장식이고 뜻은 글자가 전한다. */
export function Timeline({ items }: { items: readonly TimelineItem[] }) {
  return (
    <ol className="flex flex-col">
      {items.map((item, index) => (
        <li key={item.key} className="relative flex gap-4 pb-6 last:pb-0">
          {index < items.length - 1 && (
            <span aria-hidden className="absolute top-[0.75rem] -bottom-[0.75rem] left-[5px] w-0.5 bg-separator" />
          )}
          {/* 점은 제목 첫 줄(1.5rem) 가운데에 맞춘다. */}
          <span aria-hidden className="relative flex h-[1.5rem] w-3 shrink-0 items-center justify-center">
            <span className={cn('size-3', MARK_CLASS[item.state])} />
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
            <div className="flex min-w-0 flex-col">
              <span className="text-base font-semibold">{item.title}</span>
              {item.description && <span className="text-sm text-muted-foreground">{item.description}</span>}
            </div>
            {item.value !== undefined && (
              <span className="ml-auto text-base font-semibold tabular-nums">{item.value}</span>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
