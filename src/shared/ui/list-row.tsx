import type { MouseEvent, ReactNode } from 'react'
import { ChevronRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { cn } from '@/shared/lib/utils'

import { IconBadge } from './icon-badge'

type ListRowProps = {
  /** 왼쪽 원형 아이콘 배지. 다른 모양이 필요하면 `leading`. */
  icon?: LucideIcon
  leading?: ReactNode
  title: ReactNode
  /** 제목 옆 배지(예: "미사용"). 자리가 모자라면 제목 아래로 내려간다(큰 글씨에서 제목을 누르지 않게). */
  badge?: ReactNode
  /** 제목 아래 보조 줄(14, 회색). 예: "14:07 · 일시불" */
  description?: ReactNode
  /** 오른쪽 값(금액·건수 등). `Amount`나 짧은 글자. */
  value?: ReactNode
  /** 값 아래 작은 줄(예: 상태 배지). */
  valueDescription?: ReactNode
  /** 오른쪽 끝 요소. 화살표 앞에 온다. 배지는 `badge`로(오른쪽에 두면 큰 글씨에서 제목 폭을 빼앗는다). */
  trailing?: ReactNode
  /** 오른쪽 화살표. 기본: `to`가 있으면 표시. */
  chevron?: boolean
  /** 흐리게(예: 미사용 메뉴). 누를 수는 있다: disabled로 만들지 않는다. */
  muted?: boolean
  /** 화면 이동. 연타 잠금(`tryAcquireNavigation`)이 들어 있다. */
  to?: string
  /** 이동 대신 동작(시트 열기 등). `to`와 함께 쓰지 않는다. */
  onClick?: () => void
  'aria-label'?: string
  'aria-haspopup'?: 'dialog'
  className?: string
}

const rowClass =
  'flex min-h-18 w-full min-w-0 items-center gap-4 px-6 py-4 text-left outline-none transition-colors focus-visible:bg-muted'
const pressableClass = 'active:bg-muted hover:bg-muted/60'

/**
 * 목록 한 줄: [아이콘 배지] 제목/부제 [값] [trailing] [>]. 카드(`Card padding="list"`) 안의 `RowList > li`에 둔다.
 * `to`면 링크, `onClick`이면 버튼, 둘 다 없으면 정적 행. 행 전체가 누르는 영역(최소 72px, 위아래 여백 16),
 * 글자가 커지면 같이 늘어난다.
 */
export function ListRow({
  icon,
  leading,
  title,
  badge,
  description,
  value,
  valueDescription,
  trailing,
  chevron,
  muted = false,
  to,
  onClick,
  className,
  ...aria
}: ListRowProps) {
  const showChevron = chevron ?? to !== undefined

  const content = (
    <>
      {leading ?? (icon && <IconBadge icon={icon} muted={muted} />)}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cn('text-base font-medium', muted && 'text-muted-foreground')}>{title}</span>
          {badge}
        </span>
        {description && <span className="text-sm text-muted-foreground">{description}</span>}
      </span>
      {(value !== undefined || valueDescription !== undefined) && (
        <span className="flex shrink-0 flex-col items-end gap-0.5 text-right">
          {value !== undefined && <span className="text-base font-semibold tabular-nums">{value}</span>}
          {valueDescription}
        </span>
      )}
      {trailing}
      {showChevron && <ChevronRight className="-mr-1 size-5 shrink-0 text-muted-foreground" aria-hidden />}
    </>
  )

  const classes = cn(rowClass, className)

  if (to !== undefined) {
    const guard = (event: MouseEvent) => {
      if (!tryAcquireNavigation()) event.preventDefault()
    }
    return (
      <Link to={to} onClick={guard} className={cn(classes, pressableClass)} {...aria}>
        {content}
      </Link>
    )
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(classes, pressableClass)} {...aria}>
        {content}
      </button>
    )
  }

  return <div className={classes}>{content}</div>
}

/**
 * `ListRow`들을 담는 목록. 행 사이에 1px 구분선(`separator`, hairline보다 한 단계 진함)을 둔다:
 * 여백만으로는 같은 카드 안 행들이 붙어 보인다(iOS inset grouped·TDS List와 같은 구성).
 * 선은 제목 시작 위치부터 그린다(iOS 묶음 목록처럼, 아이콘 열은 비워 둔다). 아이콘 없는 행이면 `inset="none"`.
 */
export function RowList({
  children,
  inset = 'icon',
  className,
}: {
  children: ReactNode
  inset?: 'icon' | 'none'
  className?: string
}) {
  return (
    <ul
      className={cn(
        '[&>li]:relative [&>li+li]:before:absolute [&>li+li]:before:top-0 [&>li+li]:before:right-6 [&>li+li]:before:h-px [&>li+li]:before:bg-separator',
        // 24(행 좌우 여백) + 40(배지) + 16(간격) = 80
        inset === 'icon' ? '[&>li+li]:before:left-20' : '[&>li+li]:before:left-6',
        className,
      )}
    >
      {children}
    </ul>
  )
}
