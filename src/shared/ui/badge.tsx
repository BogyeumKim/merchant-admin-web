import type * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/shared/lib/utils'

/**
 * 상태 배지(승인·취소·실패·대기, "미사용"). 색만으로 뜻을 전하지 않도록 글자를 꼭 넣는다.
 * tone별 글자/면 대비는 모두 4.5 이상(index.css 주석).
 * 권장 대응: 승인·완료 success, 대기·처리 중·실패·거절·정지 warning, 취소·미사용·만료 neutral.
 * 빨강 tone은 두지 않는다: 빨강은 브랜드 주 동작과 오류·위험 메시지(`Notice tone="danger"`)에만 쓴다. 같은 목록에 빨간 알약과
 * 회색 글자가 섞이면 "실패한 건"이 "누를 동작"처럼 보였다(2026-12-07 기기 점검).
 */
const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-icon-12',
  {
    variants: {
      tone: {
        neutral: 'bg-secondary text-muted-foreground',
        success: 'bg-success-surface text-success',
        warning: 'bg-warning-surface text-warning',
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
