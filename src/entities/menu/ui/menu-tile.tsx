import type { MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router'

import type { FeatureStatus } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { IconBadge } from '@/shared/ui/icon-badge'
import { usePaneLink } from '@/shared/ui/list-detail'
import { Skeleton, SkeletonInline } from '@/shared/ui/skeleton'

import { blockedReason } from '../model/availability'
import type { MenuItem } from '../model/catalog'
import { useBlockedText } from '../model/use-blocked-text'

import { BlockedBadge } from './blocked-badge'

const TILE_CLASS =
  'flex h-full min-h-24 w-full min-w-0 flex-col items-center gap-2 rounded-md py-3 text-center text-sm font-medium wrap-anywhere'
const PRESSABLE_CLASS =
  'outline-none transition-colors hover:bg-muted/60 active:bg-muted aria-[current=page]:bg-muted aria-[current=page]:font-bold'

type MenuTileProps = {
  item: MenuItem
  status: FeatureStatus
  to?: string
  onPress?: () => void
}

/**
 * 메뉴 한 칸(색 아이콘 + 이름). 상태 규칙은 `MenuRow`와 같다: 막힌 메뉴도 숨기지 않고 아이콘만 흐리게 두고 이름 아래 배지를 단다.
 * 칸이 좁아 이유 문장은 누르면 여는 시트와 스크린리더 이름에만 있다.
 */
export function MenuTile({ item, status, to, onPress }: MenuTileProps) {
  const t = useT()
  const text = useBlockedText()
  const link = usePaneLink(to)
  const title = t(item.titleKey)
  const reason = blockedReason(status)
  const missing = item.kind === 'external' && item.href === null

  const content = (below?: ReactNode) => (
    <>
      <IconBadge icon={item.icon} tone={item.tone} size="lg" muted={reason !== null || missing} />
      <span className="flex min-w-0 flex-col items-center gap-1">
        {title}
        {below}
      </span>
    </>
  )

  if (item.kind === 'external') {
    // 주소 설정이 없으면 갈 곳이 없다: 누를 수 없는 칸으로 사실만 알린다.
    if (item.href === null)
      return (
        <div className={TILE_CLASS}>
          {content(<span className="text-xs text-muted-foreground">{t('menu.externalUnavailable')}</span>)}
        </div>
      )
    const guard = (event: MouseEvent) => {
      if (!tryAcquireNavigation()) event.preventDefault()
    }
    return (
      <a
        href={item.href}
        rel="noreferrer"
        onClick={guard}
        aria-label={t('menu.externalLinkLabel', { title })}
        className={`${TILE_CLASS} ${PRESSABLE_CLASS}`}
      >
        {content()}
      </a>
    )
  }

  if (reason) {
    const badge = text.badge(reason)
    return (
      <button
        type="button"
        onClick={onPress}
        aria-haspopup="dialog"
        aria-label={[title, badge, text.reason(reason)].filter(Boolean).join(', ')}
        className={`${TILE_CLASS} ${PRESSABLE_CLASS}`}
      >
        {content(<BlockedBadge reason={reason} label={badge} />)}
      </button>
    )
  }

  if (link)
    return (
      <Link {...link} className={`${TILE_CLASS} ${PRESSABLE_CLASS}`}>
        {content()}
      </Link>
    )
  return (
    <button type="button" onClick={onPress} className={`${TILE_CLASS} ${PRESSABLE_CLASS}`}>
      {content()}
    </button>
  )
}

/** 기능 상태 응답 전의 칸. 이름은 정적이라 줄 수가 실제와 같다. */
export function MenuTilePlaceholder({ item }: { item: MenuItem }) {
  const t = useT()
  return (
    <div className={TILE_CLASS}>
      <Skeleton className="size-12" />
      <SkeletonInline>{t(item.titleKey)}</SkeletonInline>
    </div>
  )
}

/**
 * 칸 격자. 한 줄에 최대 세 칸(칸 최소 폭 = 격자의 1/3): 네 칸이면 폰에서 이웃 이름이 맞붙는다("Notifications").
 * 최소 폭에 rem(4.75rem)도 걸어 큰 글씨면 칸 수가 저절로 준다. `auto-fit`이라 항목이 둘이면 두 칸이 폭을 고르게 나눈다.
 */
export function TileGrid({ children }: { children: ReactNode }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(4.75rem,calc((100%-16px)/3))),1fr))] gap-x-2 gap-y-1 px-2 py-2">
      {children}
    </ul>
  )
}
