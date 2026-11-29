import type * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'

import { cn } from '@/shared/lib/utils'

/**
 * 버튼. 높이는 고정하지 않고 최소 높이 + 세로 여백으로 잡는다(큰 글씨에서 늘어난다). 모든 크기가 44px 이상.
 * - variant: default(action 채움, 화면의 주 동작 하나), secondary(tonal 채움, 카드 안 보조 버튼), outline, ghost,
 *   destructive(되돌릴 수 없는 동작), link(빨간 글자는 action-text: 다크에서도 대비 충족)
 * - size: sm(작은 버튼, 반경 12), default(반경 12), lg(큰 필 버튼: 하단 주 버튼·시트 버튼)
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 border border-transparent bg-clip-padding text-center font-semibold transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/85',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80 active:bg-secondary/70',
        outline: 'border-input bg-card text-foreground hover:bg-muted/60 active:bg-muted',
        ghost: 'text-foreground hover:bg-muted/60 active:bg-muted',
        destructive: 'bg-destructive-surface text-destructive active:bg-destructive-surface/70',
        link: 'text-action-text underline-offset-4 hover:underline',
      },
      size: {
        sm: 'min-h-11 rounded-md px-3 py-2 text-sm',
        default: 'min-h-12 rounded-md px-4 py-2.5 text-base',
        lg: 'min-h-14 rounded-full px-6 py-3.5 text-lg',
        icon: 'size-11 rounded-full',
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
