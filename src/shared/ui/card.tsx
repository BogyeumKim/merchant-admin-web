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

/**
 * 카드 안 덩어리 사이 구분선(덩어리 위쪽에 붙인다). 행 사이 선(`RowList`)과 같이 카드 좌우 여백 24 안쪽에서 그리고
 * 카드 끝까지 닿게 그리지 않는다(카드 안 구분선은 모두 안쪽, 2026-12-07 기기 점검). 덩어리에 `border-t`를 쓰면 카드 끝까지 닿는다.
 */
export const CARD_DIVIDER_CLASS =
  'relative before:absolute before:inset-x-6 before:top-0 before:h-px before:bg-separator'

/**
 * canvas 위의 흰 카드(반경 16 `rounded-lg`: 앱 네이티브 설정 카드 16dp와 같다). 그림자 없이 바탕색 차이로만 나눈다(앱 홈과 같음).
 * 카드 안 행의 누름·선택 면은 카드가 넘침을 잘라(`overflow-hidden`) 첫·끝 행 모서리도 카드 반경을 따른다.
 */
export function Card({ className, padding = 'default', ...props }: ComponentProps<'div'> & { padding?: CardPadding }) {
  return (
    <div
      data-slot="card"
      className={cn('overflow-hidden rounded-lg bg-card text-card-foreground', PADDING[padding], className)}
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
 * 칸 수는 격자 자기 폭으로 정한다(`auto-fill`, 미디어 쿼리 없음). 한 칸 최소 폭이 rem이라 글씨가 커져 자리가 모자라면
 * 1칸으로 내려간다: 글자 크기를 창 폭에 맞춰 바꾸지 않고 칸 수만 바뀐다.
 * - 최소 20rem: 100%에서 2칸이 되려면 격자 폭 41.5rem(664px) 이상 → 폰(344~430px)은 1칸, 펼친 Fold(816)·Duo(867)는 2칸.
 *   큰 글씨는 칸 수 규칙을 따로 두지 않는다: rem 최소 폭이 커지면 격자 폭이 모자라 카드가 저절로 아래로 내려간다.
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
        'grid grid-cols-[repeat(auto-fill,minmax(min(100%,max(20rem,calc((100%-24px)/2))),1fr))] items-start gap-x-6 gap-y-8',
        className,
      )}
      {...props}
    />
  )
}

/**
 * 메뉴·설정형 탭 루트의 카드 묶음: 늘 한 열(묶음 크기가 고르지 않아(1·4·2줄) 2칸이면 묶음 사이에 빈칸이 생긴다).
 * 폰에서는 `CardGrid` 1칸과 똑같이 보인다(묶음 사이 32). 폭은 따로 묶지 않고 `Page` 폭을 채운다: 탭 루트끼리 틀이 같아야
 * 탭을 옮길 때 제목·카드 끝이 튀지 않으므로 `Page`는 이 묶음이 있어도 `CardGrid`처럼 폭 상한을 넓힌다(`data-slot` 하나로 판단).
 * 한 칸 창은 다른 탭처럼 화면 폭을 채우고, 넓은 창(840px 이상)은 목록·상세 두 칸이라 목록 칸 폭(22rem + 좌우 gutter)이 읽기 폭이 된다.
 */
export function SectionColumn({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="section-column" className={cn('flex flex-col gap-8', className)} {...props} />
}
