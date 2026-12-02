import { ExternalLink } from 'lucide-react'

import type { FeatureStatus } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { IconBadge } from '@/shared/ui/icon-badge'
import { ListRow } from '@/shared/ui/list-row'

import { useAppStatus } from '../model/app-status'
import { blockedReason } from '../model/availability'
import type { MenuItem } from '../model/catalog'
import { useBlockedText } from '../model/use-blocked-text'

import { AppStatusBadge } from './app-status-badge'
import { BlockedBadge } from './blocked-badge'

type MenuRowProps = {
  item: MenuItem
  status: FeatureStatus
  /** 쓸 수 있는 화면 항목의 경로. */
  to?: string
  /** 액션 항목 또는 막힌 항목을 눌렀을 때. */
  onPress?: () => void
}

/**
 * 메뉴 한 줄. 정적 카탈로그 + 기능 상태만으로 그린다(건수·"N곳" 같은 데이터 문구를 두지 않는다).
 * 막힌 항목도 숨기지 않고 누를 수 있다(disabled 금지): 글자는 보통 색 그대로(대비 유지), 아이콘만 흐리게,
 * 부제 줄에 배지(+이유), 오른쪽 화살표, 누르면 이유 시트. 배지는 늘 제목 아래 줄이다(제목 길이에 따라 자리가 바뀌지 않게).
 */
export function MenuRow({ item, status, to, onPress }: MenuRowProps) {
  const t = useT()
  const text = useBlockedText()
  const title = t(item.titleKey)
  const reason = blockedReason(status)
  const appStatus = useAppStatus(item.kind === 'action' ? item.appStatus : undefined)

  if (item.kind === 'external') {
    if (item.href === null) {
      // 주소 설정이 없으면 갈 곳이 없다: 숨기지 않고 글자는 보통, 아이콘만 흐리게 + 부제로 사실만 알린다(누를 수 없는 정적 행).
      return (
        <ListRow
          leading={<IconBadge icon={item.icon} muted />}
          title={title}
          description={t('menu.externalUnavailable')}
        />
      )
    }
    return (
      <ListRow
        icon={item.icon}
        title={title}
        href={item.href}
        trailing={<ExternalLink className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
        aria-label={t('menu.externalLinkLabel', { title })}
      />
    )
  }

  if (!reason) {
    if (to) return <ListRow icon={item.icon} title={title} to={to} />
    // 액션(로그아웃 등)은 화살표 없음. 앱 상태(생체 인증 등)는 막힌 배지와 같은 자리(제목 아래 줄)에 보여 주기만 한다.
    return (
      <ListRow
        icon={item.icon}
        title={title}
        description={appStatus && <AppStatusBadge status={appStatus} />}
        onClick={onPress}
      />
    )
  }

  const badge = text.badge(reason)
  const reasonText = text.reason(reason)
  return (
    <ListRow
      leading={<IconBadge icon={item.icon} muted />}
      title={title}
      description={
        <span className="flex flex-col items-start gap-1">
          <BlockedBadge reason={reason} label={badge} />
          {reasonText}
        </span>
      }
      chevron
      onClick={onPress}
      aria-haspopup="dialog"
      // 스크린리더가 상태와 이유를 제목과 함께 읽는다.
      aria-label={[title, badge, reasonText].filter(Boolean).join(', ')}
    />
  )
}
