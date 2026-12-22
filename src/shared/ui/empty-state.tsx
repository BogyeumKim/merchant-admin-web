import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './empty'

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
 * 결과 없음·준비 중 같은 안내. 카드 안이나 화면 가운데 모두 쓴다. 안쪽은 shadcn `Empty`다.
 * 그림 배지(연한 범주 면 원 + 선 아이콘) + 굵은 한 줄(+ 회색 보조 한 줄) + 다음 행동.
 * `Empty` 기본값 중 우리 규칙과 다른 것만 여기서 맞춘다.
 * - 남는 높이를 채우지 않는다(`flex-none`): 화면 본문(`PageContent`)에서 가운데로 늘어나지 않고 지금 자리에 둔다.
 * - 바깥 여백 위아래 40·좌우 24, 테두리 없음(점선 테두리는 쓰지 않는다).
 * - 제목은 본문 굵게(16), 보조 줄은 14 회색. 글자는 기본 흐름을 따른다.
 */
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <Empty className={cn('flex-none gap-0 rounded-none border-0 px-6 py-10 text-wrap', className)}>
      <EmptyHeader className="max-w-none gap-1">
        {Icon && (
          <EmptyMedia className="mb-3">
            <span
              aria-hidden
              className="inline-flex size-18 items-center justify-center rounded-full bg-category-indigo-surface text-category-indigo"
            >
              <Icon className="size-8" strokeWidth={1.75} />
            </span>
          </EmptyMedia>
        )}
        <EmptyTitle className="font-sans text-base font-semibold tracking-normal">{title}</EmptyTitle>
        {description && <EmptyDescription className="text-sm">{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent className="mt-4 w-auto max-w-none">{action}</EmptyContent>}
    </Empty>
  )
}
