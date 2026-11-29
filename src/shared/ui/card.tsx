import { useId, type ComponentProps, type ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'

type CardPadding = 'default' | 'list' | 'none'

const PADDING: Record<CardPadding, string> = {
  /** 내용 카드: 앱 HomeCard와 같은 24 */
  default: 'flex flex-col gap-4 p-6',
  /** `ListRow`를 담는 카드: 행이 좌우 여백을 가진다 */
  list: 'py-2',
  none: '',
}

/** canvas 위의 흰 카드(반경 24). 그림자 없이 바탕색 차이로만 나눈다(앱 홈과 같음). */
export function Card({ className, padding = 'default', ...props }: ComponentProps<'div'> & { padding?: CardPadding }) {
  return (
    <div
      data-slot="card"
      className={cn('overflow-hidden rounded-2xl bg-card text-card-foreground', PADDING[padding], className)}
      {...props}
    />
  )
}

/** 카드 안 굵은 제목(17, 앱 headline). 오른쪽에 "전체보기" 같은 링크를 둘 수 있다. */
export function CardTitle({
  children,
  action,
  as: Heading = 'h2',
  id,
}: {
  children: ReactNode
  action?: ReactNode
  as?: 'h2' | 'h3'
  id?: string
}) {
  return (
    <div className="flex items-center gap-2">
      <Heading id={id} className="min-w-0 flex-1 text-lg font-semibold">
        {children}
      </Heading>
      {action}
    </div>
  )
}

type SectionProps = {
  /** 카드 위 작은 회색 묶음 제목. 없으면 제목 없는 묶음. */
  title?: ReactNode
  /** 제목 오른쪽(예: 건수, 작은 링크). */
  action?: ReactNode
  padding?: CardPadding
  className?: string
  children: ReactNode
}

/** 묶음 하나 = 카드 하나. 제목은 카드 바깥 위에 작은 회색 글씨로 둔다(토스 혜택 탭, 앱 메뉴와 같은 구성). */
export function Section({ title, action, padding = 'default', className, children }: SectionProps) {
  const titleId = useId()
  return (
    <section aria-labelledby={title ? titleId : undefined} className={cn('flex flex-col gap-2', className)}>
      {(title !== undefined || action !== undefined) && (
        <div className="flex items-end gap-2 px-1">
          {title && (
            <h2 id={titleId} className="min-w-0 flex-1 text-sm font-medium text-muted-foreground">
              {title}
            </h2>
          )}
          {action && <div className="ml-auto shrink-0">{action}</div>}
        </div>
      )}
      <Card padding={padding}>{children}</Card>
    </section>
  )
}
