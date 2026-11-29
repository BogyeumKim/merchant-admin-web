import type { ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

type NoticeTone = 'info' | 'success' | 'warning' | 'danger'

const TONE: Record<NoticeTone, { box: string; icon: string; Icon: LucideIcon }> = {
  info: { box: 'border-border bg-info-surface', icon: 'text-muted-foreground', Icon: Info },
  success: { box: 'border-success/30 bg-success-surface', icon: 'text-success', Icon: CircleCheck },
  warning: { box: 'border-warning/30 bg-warning-surface', icon: 'text-warning', Icon: TriangleAlert },
  danger: { box: 'border-destructive/40 bg-destructive-surface', icon: 'text-destructive', Icon: CircleAlert },
}

type NoticeProps = {
  tone?: NoticeTone
  title?: string
  children?: ReactNode
  /** 제출 실패처럼 바로 알려야 하면 "alert". 늘 떠 있는 안내는 생략. */
  role?: 'alert' | 'status'
  className?: string
}

/**
 * 작은 안내·오류 상자(반경 16). 색조 면 + 테두리 + 아이콘 + 글자로 뜻을 전한다(색만으로 알리지 않음).
 * 본문 글자는 기본 글자색이라 어느 tone에서도 대비가 충분하다.
 */
export function Notice({ tone = 'info', title, children, role, className }: NoticeProps) {
  const { box, icon, Icon } = TONE[tone]
  return (
    <div role={role} className={cn('flex gap-3 rounded-lg border p-4', box, className)}>
      <Icon className={cn('mt-0.5 size-5 shrink-0', icon)} aria-hidden />
      <div className="flex min-w-0 flex-col gap-1 text-sm">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-foreground">{children}</div>}
      </div>
    </div>
  )
}
