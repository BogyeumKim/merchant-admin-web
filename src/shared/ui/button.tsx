import type * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'

import { cn } from '@/shared/lib/utils'

/**
 * 버튼. 높이는 고정하지 않고 최소 높이 + 세로 여백으로 잡는다(큰 글씨에서 늘어난다). 모든 크기가 44px 이상.
 * 위계(토스·SOL과 같은 3단, 색만 우리 브랜드 빨강):
 * - default: 빨강 채움. 화면의 주 동작 하나(하단 주 버튼, 시트 확정).
 * - tonal: 연빨강 면 + 빨간 글자(action-surface/action-text). 주 버튼 다음 동작, 빈 상태·오류의 다음 행동.
 * - secondary: 회색 면. 덜 중요한 동작(카드 안 작은 버튼, 시트의 보조 버튼 [초기화]·[수정]).
 * - ghost: 바탕 없는 아이콘 버튼(닫기·이전/다음). link: 글자 링크(빨간 글자는 action-text).
 * 파랑은 강조색으로 쓰지 않는다. 누르면 살짝 줄어 눌린 느낌을 준다(동작 줄이기 설정이면 줄지 않음).
 * - size: sm(작은 버튼, 반경 12), default(반경 12), lg(큰 필 버튼: 하단 주 버튼·시트 버튼), icon(44 원형)
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 border border-transparent bg-clip-padding text-center font-semibold transition-[color,background-color,transform] duration-150 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive motion-reduce:active:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[20px]",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/85',
        tonal: 'bg-action-surface text-action-text hover:bg-action-surface/80 active:bg-action-surface/70',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 active:bg-secondary/70',
        ghost: 'text-foreground hover:bg-muted/60 active:bg-muted',
        link: 'text-action-text underline-offset-4 hover:underline',
      },
      size: {
        sm: 'min-h-11 rounded-md px-3 py-2 text-sm',
        default: 'min-h-12 rounded-md px-4 py-2.5 text-base',
        lg: 'min-h-14 rounded-full px-6 py-3.5 text-lg',
        icon: 'size-[44px] rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
