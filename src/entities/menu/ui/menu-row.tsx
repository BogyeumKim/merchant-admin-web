import type { FeatureStatus } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Badge } from '@/shared/ui/badge'
import { ListRow } from '@/shared/ui/list-row'

import type { MenuItem } from '../model/catalog'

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
  const isPage = item.kind === 'page'

  if (to && !unavailable) {
    return <ListRow icon={item.icon} title={title} to={to} />
  }

  return (
    <ListRow
      icon={item.icon}
      title={title}
      muted={unavailable}
      onClick={onPress}
      // 화면 항목은 미사용이어도 화살표를 둔다(눌러서 이유를 볼 수 있음). 액션(로그아웃)은 화살표 없음.
      chevron={isPage}
      badge={
        unavailable && (
          <Badge tone="neutral" aria-hidden>
            {t('common.unavailable')}
          </Badge>
        )
      }
      // 스크린리더가 상태를 함께 읽도록 배지 대신 라벨에 넣는다.
      aria-label={unavailable ? `${title}, ${t('common.unavailable')}` : undefined}
      aria-haspopup={unavailable ? 'dialog' : undefined}
    />
  )
}
