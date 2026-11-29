import type { ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'

/** 이름–값 목록(`dl`). 카드(`Card`) 안에 둔다. 큰 글씨에서 값이 넘치면 다음 줄로 내려간다(가로 스크롤 없음). */
export function DetailRows({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn('flex flex-col gap-3', className)}>{children}</dl>
}

type DetailRowProps = {
  label: ReactNode
  value: ReactNode
  /** 이름 아래 작은 보조 줄(예: "수수료 1,000원 + 부가세 100원") */
  hint?: ReactNode
  /** 합계 줄처럼 굵게 */
  strong?: boolean
}

/**
 * 첫 줄: 이름(왼쪽) + 값(오른쪽). 보조 줄은 그 아래 왼쪽에 따로 둔다.
 * 보조 줄을 이름 칸 안에 넣으면 이름 칸이 넓어져 값이 아래로 떨어지므로, 줄 전체 폭(basis-full)의 별도 `dd`로 둔다.
 */
export function DetailRow({ label, value, hint, strong = false }: DetailRowProps) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
      <dt className={cn('min-w-0', strong ? 'text-base font-semibold' : 'text-base text-muted-foreground')}>{label}</dt>
      <dd
        className={cn(
          'ml-auto text-right tabular-nums',
          strong ? 'text-lg font-bold' : 'text-base font-medium text-foreground',
        )}
      >
        {value}
      </dd>
      {hint && <dd className="basis-full text-sm text-muted-foreground tabular-nums">{hint}</dd>}
    </div>
  )
}

/** 합계 줄 위의 구분선. */
export function DetailDivider() {
  return <div aria-hidden className="h-px bg-separator" />
}
