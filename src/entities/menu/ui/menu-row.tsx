import type { AccountFeature } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { formatNumber } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Badge } from '@/shared/ui/badge'
import { ListRow } from '@/shared/ui/list-row'

import type { MenuItem } from '../model/catalog'

type MenuRowProps = {
  item: MenuItem
  feature: AccountFeature
  /** 쓸 수 있는 화면 항목의 경로. */
  to?: string
  /** 액션 항목 또는 쓸 수 없는 항목을 눌렀을 때. */
  onPress?: () => void
}

/**
 * 메뉴 한 줄. 쓸 수 없는 항목도 누를 수 있다(disabled 금지): 흐리게 + 배지("미사용"/"정지"), 누르면 안내 시트.
 * 그룹 계정에서 쓸 수 있으면 부제에 "N곳에서 쓸 수 있어요"(가맹점 선택 시트에 몇 곳이 나올지 미리 알린다, references 16-5).
 * notApplicable 항목은 목록에서 이미 빠져 여기 오지 않는다.
 */
export function MenuRow({ item, feature, to, onPress }: MenuRowProps) {
  const t = useT()
  const locale = useLocale()
  const title = t(item.titleKey)
  const blocked = feature.status !== 'available'
  const isPage = item.kind === 'page'
  const description =
    feature.availableCount !== null
      ? t('menu.availableAt').replace('{count}', formatNumber(feature.availableCount, locale))
      : undefined

  if (to && !blocked) {
    return <ListRow icon={item.icon} title={title} description={description} to={to} />
  }

  const badgeText = feature.status === 'suspended' ? t('common.suspended') : t('common.unavailable')

  return (
    <ListRow
      icon={item.icon}
      title={title}
      muted={blocked}
      onClick={onPress}
      // 화면 항목은 막혀도 화살표를 둔다(눌러서 이유를 볼 수 있음). 액션(로그아웃)은 화살표 없음.
      chevron={isPage}
      badge={
        blocked && (
          <Badge tone="neutral" aria-hidden>
            {badgeText}
          </Badge>
        )
      }
      // 스크린리더가 상태를 함께 읽도록 배지 대신 라벨에 넣는다.
      aria-label={blocked ? `${title}, ${badgeText}` : undefined}
      aria-haspopup={blocked ? 'dialog' : undefined}
    />
  )
}
