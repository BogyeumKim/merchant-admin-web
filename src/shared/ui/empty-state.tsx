import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

type EmptyStateProps = {
  icon?: LucideIcon
  title: string
  description?: string
  /** 다음 행동 버튼(예: 기간 바꾸기). `Button variant="secondary"`를 권장. */
  action?: ReactNode
  className?: string
}

/** 결과 없음·준비 중 같은 안내. 카드 안이나 화면 가운데 모두 쓴다. 그림 대신 아이콘 하나만 둔다. */
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-2 px-6 py-12 text-center', className)}>
      {Icon && (
        <span aria-hidden className="mb-2 inline-flex size-14 items-center justify-center rounded-full bg-secondary">
          <Icon className="size-7 text-ink" strokeWidth={1.75} />
        </span>
      )}
      <p className="text-lg font-semibold">{title}</p>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
