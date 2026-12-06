import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

type EmptyStateProps = {
  icon?: LucideIcon
  /**
   * 짧은 한 줄. 무엇이 없는지 기간·필터 이름을 넣어 쓴다("12월 취소 내역이 없어요"):
   * `t(key, { period })` 문자열이나, 자리에 요소를 끼우면 `<Message k=… vars={…} />`를 그대로 넘긴다.
   */
  title: ReactNode
  /** 필요할 때만 아래 회색 보조 한 줄(예: "조건을 바꿔 보세요"). */
  description?: ReactNode
  /** 다음 행동 버튼(예: 기간 넓히기, 조건 초기화). `Button variant="tonal"`. */
  action?: ReactNode
  className?: string
}

/**
 * 결과 없음·준비 중 같은 안내. 카드 안이나 화면 가운데 모두 쓴다.
 * 토스·당근 빈 목록처럼 회색 아이콘 하나 + 굵은 한 줄(+ 회색 보조 한 줄)만 둔다: 그림·원 바탕 없이 조용하게.
 */
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-1 px-6 py-10 text-center', className)}>
      {Icon && <Icon aria-hidden className="mb-3 size-10 text-muted-foreground" strokeWidth={1.5} />}
      <p className="text-base font-semibold break-keep">{title}</p>
      {description && <p className="text-sm break-keep text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
