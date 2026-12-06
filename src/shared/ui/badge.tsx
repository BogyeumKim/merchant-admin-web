import type * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/shared/lib/utils'

/**
 * 상태 배지(승인·취소·실패·대기, "미사용"). 색만으로 뜻을 전하지 않도록 글자를 꼭 넣는다.
 * tone별 글자/면 대비는 모두 4.5 이상(index.css 주석).
 * 권장 대응: 승인·완료 success, 대기·처리 중 warning, 실패·거절 danger, 취소·미사용·만료 neutral, 새 소식 action.
 */
const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-[8px] py-[2px] text-xs font-semibold whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-[12px]',
  {
    variants: {
      tone: {
        neutral: 'bg-secondary text-muted-foreground',
        action: 'bg-action-surface text-action-text',
        success: 'bg-success-surface text-success',
        warning: 'bg-warning-surface text-warning',
        danger: 'bg-destructive-surface text-destructive',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
)

type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>['tone']>

function Badge({ className, tone = 'neutral', ...props }: React.ComponentProps<'span'> & { tone?: BadgeTone }) {
  return <span data-slot="badge" data-tone={tone} className={cn(badgeVariants({ tone }), className)} {...props} />
}

export { Badge, badgeVariants, type BadgeTone }
