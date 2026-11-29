import type { MouseEvent, ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

import type { FeatureStatus } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'

import type { MenuItem } from '../model/catalog'

const rowClass =
  'flex w-full items-center gap-3 px-gutter py-row text-left transition-colors active:bg-muted hover:bg-muted/60 focus-visible:bg-muted focus-visible:outline-none'

type MenuRowProps = {
  item: MenuItem
  status: FeatureStatus
  /** 쓸 수 있는 화면 항목의 경로. */
  to?: string
  /** 액션 항목 또는 쓸 수 없는 항목을 눌렀을 때. */
  onPress?: () => void
}

/** 메뉴 한 줄. 쓸 수 없는 항목도 누를 수 있다(disabled 금지): 흐리게 + "미사용" 배지, 누르면 안내 시트. */
export function MenuRow({ item, status, to, onPress }: MenuRowProps) {
  const t = useT()
  const title = t(item.titleKey)
  const unavailable = status !== 'available'
  const Icon = item.icon

  const content: ReactNode = (
    <>
      <Icon
        className={cn('size-5 shrink-0', unavailable ? 'text-muted-foreground/60' : 'text-muted-foreground')}
        aria-hidden
      />
      <span className={cn('min-w-0 flex-1 text-base', unavailable && 'text-muted-foreground')}>{title}</span>
      {unavailable && (
        <Badge variant="outline" className="shrink-0 text-muted-foreground" aria-hidden>
          {t('common.unavailable')}
        </Badge>
      )}
      {item.kind === 'page' && <ChevronRight className="size-4 shrink-0 text-muted-foreground/70" aria-hidden />}
    </>
  )

  if (to && !unavailable) {
    const guard = (event: MouseEvent) => {
      if (!tryAcquireNavigation()) event.preventDefault()
    }
    return (
      <Link to={to} onClick={guard} className={rowClass}>
        {content}
      </Link>
    )
  }

  return (
    <button
      type="button"
      onClick={onPress}
      // 스크린리더가 상태를 함께 읽도록 배지 대신 라벨에 넣는다.
      aria-label={unavailable ? `${title}, ${t('common.unavailable')}` : undefined}
      aria-haspopup={unavailable ? 'dialog' : undefined}
      className={rowClass}
    >
      {content}
    </button>
  )
}
