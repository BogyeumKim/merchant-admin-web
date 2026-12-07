import type { MouseEvent, ReactNode } from 'react'
import { ChevronRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { cn } from '@/shared/lib/utils'

import { IconBadge, type IconBadgeTone } from './icon-badge'
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from './item'
import { ToolIcon } from './tool-icon'
import { useOpensInDetailPane, usePaneLink } from './list-detail'

type ListRowProps = {
  /** 왼쪽 원형 아이콘 배지. 다른 모양이 필요하면 `leading`. */
  icon?: LucideIcon
  /** 아이콘 배지의 범주색(메뉴·서비스 목록). 없으면 무채색(탐색·도구·설정·거래 목록). */
  iconTone?: IconBadgeTone
  leading?: ReactNode
  /**
   * 아이콘이 뜻을 가질 때(예: 결제수단) 스크린리더가 읽을 이름. 아이콘은 장식으로 숨기고 이 글자를 제목 앞에 읽는다.
   * 큰 글씨에서 아이콘을 숨겨도 이 글자는 남는다.
   */
  iconLabel?: string
  /** 제목 위 작은 줄(14, 회색). 예: 알림의 `<MetaLine items={[분류, "51분 전"]} />`(토스 알림: 출처·시각이 제목 위). */
  overline?: ReactNode
  title: ReactNode
  /** 제목 옆 배지(예: "미사용"). 자리가 모자라면 제목 아래로 내려간다(큰 글씨에서 제목을 누르지 않게). */
  badge?: ReactNode
  /** 제목 아래 보조 줄(14, 회색). 예: `<MetaLine items={[시각, 결제수단, 할부]} />` */
  description?: ReactNode
  /**
   * 보조 줄 아래 작은 줄(12, 회색). 예: 가맹점명. 이름 끝(지점 번호)이 가장 중요한 구분자라 한 줄 말줄임으로 자르지 않고
   * 낱말 단위로 두 줄까지 꺾고, 그래도 넘치면 말줄임한다.
   */
  caption?: ReactNode
  /** 오른쪽 값(금액·건수 등, 굵게). `Amount`나 짧은 글자. */
  value?: ReactNode
  /** 값 아래 회색 보조 값(14). 예: 상태 글자 "취소", 거래 후 잔액, 또는 상태 `Badge`. */
  valueDescription?: ReactNode
  /** 오른쪽 끝 요소. 화살표 앞에 온다. 배지는 `badge`로(오른쪽에 두면 큰 글씨에서 제목 폭을 빼앗는다). */
  trailing?: ReactNode
  /** 오른쪽 화살표. 기본: `to`가 있으면 표시. 넓은 창 두 칸에서 옆 상세 칸에 여는 행은 늘 숨긴다. */
  chevron?: boolean
  /** 흐리게(예: 미사용 메뉴). 누를 수는 있다: disabled로 만들지 않는다. */
  muted?: boolean
  /** 화면 이동. 연타 잠금(`tryAcquireNavigation`)이 들어 있다. */
  to?: string
  /**
   * 앱 밖 주소(예: 카카오톡 채널). 일반 `<a href>`(target 없음)로 이동하고 앱 WebView가 외부로 연다.
   * 연타 잠금이 들어 있다. `to`·`onClick`과 함께 쓰지 않는다. 외부라는 표시(아이콘)와 `aria-label`은 사용처가 단다.
   */
  href?: string
  /** 이동 대신 동작(시트 열기 등). `to`와 함께 쓰지 않는다. */
  onClick?: () => void
  'aria-label'?: string
  'aria-haspopup'?: 'dialog'
  className?: string
}

/**
 * 행은 컨테이너 쿼리 기준(`@container`)이다. 글자 칸 폭을 rem으로 재므로 글자가 커질수록 같은 화면에서도 "좁은 행"이 된다.
 * 기준은 `row-narrow` variant 하나(index.css): 행 안쪽 폭에서 아이콘·화살표 자리(px)를 빼고 글자 칸이 9rem보다 좁으면.
 * 아이콘·여백은 px라 큰 글씨에서도 그대로이고, 글자 칸만 rem으로 잰다. 좁은 행에서는
 * - 왼쪽 아이콘 배지를 숨긴다(아이콘 40 + 간격이 글자 칸을 반 가까이 먹어 제목이 한 단어씩 꺾인다).
 * - 오른쪽 값(금액·배지)을 제목 아래 왼쪽 정렬로 내린다.
 * 화살표는 늘 행 오른쪽 끝 세로 가운데에 있다(글자 흐름 밖의 형제 요소).
 *
 * 안쪽은 shadcn `Item`이다(`Item asChild`로 링크·버튼에 입힌다). 원본 기본값 중 우리 행과 다른 것만 덮는다:
 * 줄바꿈 없는 한 줄 배치(`flex-nowrap`, 좁은 행 배치는 위 컨테이너 쿼리가 맡는다), 테두리·모서리 없음(카드가 모서리를 가진다),
 * 여백 좌우 24·위아래 16, 최소 높이 72, 글자 16. `data-slot`은 `list-row`로 둔다(포커스 링 규칙이 행을 알아본다, index.css).
 */
const rowClass =
  '@container min-h-18 min-w-0 flex-nowrap gap-4 rounded-none border-0 px-6 py-4 text-left text-base focus-visible:bg-muted/60'
/** 누르는 행: 원본 링크 hover(`bg-muted`)보다 옅게, 누르는 동안 `bg-muted`. */
const pressableClass = 'hover:bg-muted/60 active:bg-muted [a]:hover:bg-muted/60'
/**
 * 넓은 창 목록·상세에서 상세 칸에 연 행(`aria-current="page"`): 안쪽으로 들인 둥근 면(`::before`, 좌우 8·위아래 4, 반경 12: 카드(16) 안쪽에 놓여 한 단계 작게)을 깔고
 * 그 왼쪽 끝에 ink 막대(`::after`)를 둔다. 면을 행 사각형 전체에 깔면 첫·끝 행에서 카드 둥근 모서리에 잘려 모서리 밖으로 삐져
 * 보였다(Android 12L·iPad 분할 목록처럼 들인 면). 면은 행 안쪽 쌓임 맥락(`isolate`)의 맨 뒤라 글자를 가리지 않는다.
 * 색 하나에만 기대지 않게 막대 모양을 같이 쓴다. 빨강은 주 버튼·링크 전용이라 쓰지 않는다.
 * 선택 행은 사각형 hover·누름 면을 끈다(들인 면과 겹쳐 사각형이 다시 보이지 않게).
 */
const selectedClass =
  'relative isolate aria-[current=page]:before:absolute aria-[current=page]:before:inset-x-2 aria-[current=page]:before:inset-y-1 aria-[current=page]:before:-z-10 aria-[current=page]:before:rounded-md aria-[current=page]:before:bg-muted aria-[current=page]:after:absolute aria-[current=page]:after:inset-y-4 aria-[current=page]:after:left-2 aria-[current=page]:after:w-1 aria-[current=page]:after:rounded-full aria-[current=page]:after:bg-ink aria-[current=page]:hover:bg-transparent aria-[current=page]:active:bg-transparent aria-[current=page]:[a]:hover:bg-transparent'

/**
 * 목록 한 줄: [아이콘 배지] 제목/부제/캡션 [값] [trailing] [>].
 * 거래형 2단 줄(SOL·토스): 왼쪽 굵은 이름 + 회색 보조 줄, 오른쪽 굵은 금액 + 회색 보조 값. 제목·금액을 말줄임으로 숨기지 않는다(큰 글씨는 값을 아래로 내림). 카드(`Card padding="list"`) 안의 `RowList > li`에 둔다.
 * `to`면 링크, `onClick`이면 버튼, 둘 다 없으면 정적 행. 행 전체가 누르는 영역(최소 72px, 위아래 여백 16),
 * 글자가 커지면 같이 늘어난다.
 * 부제·캡션은 `ItemDescription`을 쓰지 않는다: 원본은 두 줄 말줄임이고, 있으면 아이콘을 위로 붙여(`self-start`) 지금의
 * 세로 가운데 배치가 바뀐다.
 * 부제·캡션은 한글 표준 줄바꿈 쌍(`break-keep` + `wrap-anywhere`)을 행 한 곳에 둔다: 어절 단위로 꺾되("2,670,000원이"를
 * 가운데서 자르지 않음), 한 줄보다 긴 어절(큰 글씨의 긴 금액·영문 주소)만 칸 안에서 끊어 행 밖으로 넘치지 않게 한다.
 * 화면마다 같은 클래스를 덧붙이지 않는다.
 */
export function ListRow({
  icon,
  iconTone,
  leading,
  iconLabel,
  overline,
  title,
  badge,
  description,
  caption,
  value,
  valueDescription,
  trailing,
  chevron,
  muted = false,
  to,
  href,
  onClick,
  className,
  ...aria
}: ListRowProps) {
  // 넓은 창 두 칸에서 옆 상세 칸을 바꾸는 행은 [>]를 두지 않는다(`useOpensInDetailPane`).
  const opensInDetailPane = useOpensInDetailPane(to)
  const showChevron = (chevron ?? to !== undefined) && !opensInDetailPane
  // 목록·상세 묶음 안이면 이동 방법(push/replace)과 선택 표시를 칸이 정한다. 밖이면 보통 링크(연타 잠금만).
  const link = usePaneLink(to)
  const lead = leading ?? (icon && <IconBadge icon={icon} tone={iconTone} muted={muted} />)
  const hasValue = value !== undefined || valueDescription !== undefined

  const content = (
    <>
      {lead && <ItemMedia className="row-narrow:hidden">{lead}</ItemMedia>}
      <div className="flex min-w-0 flex-1 items-center gap-4 row-narrow:flex-col row-narrow:items-start row-narrow:gap-1">
        <ItemContent className="w-full min-w-0 gap-0.5">
          {overline && <span className="text-sm text-muted-foreground">{overline}</span>}
          <ItemTitle className="line-clamp-none flex w-auto flex-wrap gap-x-2 gap-y-1 text-base leading-normal font-semibold">
            <span className={cn(muted && 'text-muted-foreground')}>
              {iconLabel && <span className="sr-only">{iconLabel}, </span>}
              {title}
            </span>
            {badge}
          </ItemTitle>
          {description && <span className="text-sm wrap-anywhere break-keep text-muted-foreground">{description}</span>}
          {caption && (
            <span className="line-clamp-2 text-xs wrap-anywhere break-keep text-muted-foreground">{caption}</span>
          )}
        </ItemContent>
        {hasValue && (
          <span className="flex shrink-0 flex-col items-end gap-0.5 text-right row-narrow:flex-row row-narrow:flex-wrap row-narrow:items-center row-narrow:gap-x-2 row-narrow:text-left">
            {value !== undefined && <span className="text-base font-semibold tabular-nums">{value}</span>}
            {valueDescription !== undefined && (
              <span className="text-sm text-muted-foreground">{valueDescription}</span>
            )}
          </span>
        )}
      </div>
      {trailing && <ItemActions>{trailing}</ItemActions>}
      {showChevron && <ToolIcon icon={ChevronRight} className="-mr-1 text-muted-foreground" />}
    </>
  )

  const classes = cn(rowClass, className)

  if (link !== undefined) {
    return (
      <Item asChild data-slot="list-row" className={cn(classes, pressableClass, selectedClass)}>
        <Link {...link} {...aria}>
          {content}
        </Link>
      </Item>
    )
  }

  if (href !== undefined) {
    const guard = (event: MouseEvent) => {
      if (!tryAcquireNavigation()) event.preventDefault()
    }
    return (
      <Item asChild data-slot="list-row" className={cn(classes, pressableClass)}>
        <a href={href} rel="noreferrer" onClick={guard} {...aria}>
          {content}
        </a>
      </Item>
    )
  }

  if (onClick) {
    return (
      <Item asChild data-slot="list-row" className={cn(classes, pressableClass)}>
        <button type="button" onClick={onClick} {...aria}>
          {content}
        </button>
      </Item>
    )
  }

  return (
    <Item data-slot="list-row" className={classes}>
      {content}
    </Item>
  )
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
        '@container [&>li]:relative [&>li+li]:before:absolute [&>li+li]:before:top-0 [&>li+li]:before:right-6 [&>li+li]:before:h-px [&>li+li]:before:bg-separator',
        // 행 좌우 여백(24) + 배지(40) + 간격(16) = 80(모두 px라 큰 글씨에서도 같다).
        // 좁은 행(큰 글씨)에서는 ListRow가 아이콘을 숨기므로 선을 제목 시작(24)에 맞춘다. 이 목록의 폭은 행 좌우 여백(48)을
        // 더한 값이라 `row-narrow`(index.css)의 기준에 48px을 더해 같은 지점에서 바꾼다.
        inset === 'icon'
          ? '[&>li+li]:before:left-20 @max-[calc(9rem+144px)]:[&>li+li]:before:left-6'
          : '[&>li+li]:before:left-6',
        className,
      )}
    >
      {children}
    </ul>
  )
}
