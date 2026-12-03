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

/**
 * 카드 안 굵은 제목(17, 앱 headline). 오른쪽에 "전체보기" 같은 링크를 둘 수 있다.
 * 제목 칸은 최소 10rem: 좁은 화면·큰 글씨에서 제목을 짜부라뜨리지 않고 오른쪽 요소를 다음 줄로 내린다.
 */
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
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <Heading id={id} className="min-w-0 flex-[1_1_10rem] text-lg font-semibold">
        {children}
      </Heading>
      {action && <div className="ml-auto shrink-0">{action}</div>}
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

/**
 * 묶음 하나 = 카드 하나. 제목은 카드 바깥 위에 작은 회색 글씨로 둔다(토스 혜택 탭, 앱 메뉴와 같은 구성).
 * 제목 줄은 `CardTitle`과 같이 제목 칸 최소 10rem을 지키고, 모자라면 오른쪽 요소를 다음 줄 오른쪽으로 내린다.
 */
export function Section({ title, action, padding = 'default', className, children }: SectionProps) {
  const titleId = useId()
  return (
    <section aria-labelledby={title ? titleId : undefined} className={cn('flex flex-col gap-2', className)}>
      {(title !== undefined || action !== undefined) && (
        <div className="flex flex-wrap items-end gap-x-2 gap-y-0.5 px-1">
          {title && (
            <h2 id={titleId} className="min-w-0 flex-[1_1_10rem] text-sm font-medium text-muted-foreground">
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

/**
 * 대시보드형 화면(탭 루트 메뉴 묶음 등)의 카드 격자. 폰은 1칸, 펼친 폴더블(Fold·Duo)은 2칸, 그 이상 늘리지 않는다.
 * 목록·상세·입력 화면과 시트에는 쓰지 않는다(늘 1칸).
 *
 * 칸 수는 격자 자기 폭으로 정한다(`auto-fill`, 미디어 쿼리 없음). 한 칸 최소 폭이 rem이라 큰 글씨면 같은 화면에서도
 * 1칸으로 내려간다: 글자 크기를 창 폭에 맞춰 바꾸지 않고 칸 수만 바뀐다.
 * - 최소 20rem: 100%에서 2칸이 되려면 격자 폭 41.5rem(664px) 이상 → 폰(344~430px)은 1칸, 펼친 Fold(816)·Duo(867)는 2칸.
 *   다만 Duo(950)는 글꼴 130%에서도 격자 폭이 2칸 기준보다 넓어, 큰 글씨 1칸 규칙은 `large-text:grid-cols-1`로 따로 지킨다
 *   (앱 글꼴 배율 ≥ 1.3, 폭만으로는 가를 수 없는 경우라 AGENTS.md 큰 글씨 규칙대로 전역 상태를 쓴다).
 * - `max(20rem, (100% - 간격)/2)`: 칸이 절반보다 좁아지지 않게 해 3칸 이상을 막는다.
 * - `min(100%, …)`: 아주 큰 글씨의 좁은 폰에서 20rem이 격자보다 넓어 가로로 넘치는 것을 막는다.
 * 높이가 다른 카드가 옆에 놓이면 짧은 쪽을 늘리지 않고 위에 붙인다(`items-start`, 빈 흰 카드가 생기지 않게).
 * 읽는 순서는 DOM 순서(왼→오, 위→아래)라 화면 읽기 순서와 같다.
 * `data-slot`으로 `Page`가 이 격자를 알아보고 폭 상한을 넓힌다(카드 수와 무관: 탭마다 제목 위치가 같게).
 * `auto-fill`이라 카드가 하나여도 빈 칸이 남아 카드는 첫 칸 폭만 쓴다(64rem 전체로 늘어나지 않는다).
 */
export function CardGrid({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-grid"
      className={cn(
        'grid grid-cols-[repeat(auto-fill,minmax(min(100%,max(20rem,calc((100%-1.5rem)/2))),1fr))] items-start gap-x-6 gap-y-8 large-text:grid-cols-1',
        className,
      )}
      {...props}
    />
  )
}
