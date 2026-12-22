import { ExternalLink } from 'lucide-react'

import type { FeatureStatus } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { IconBadge } from '@/shared/ui/icon-badge'
import { useOpensInDetailPane } from '@/shared/ui/list-detail'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Skeleton, SkeletonInline } from '@/shared/ui/skeleton'
import { ToolIcon } from '@/shared/ui/tool-icon'

import { blockedReason } from '../model/availability'
import { MENU_ACTIONS, type MenuItem } from '../model/catalog'
import { useBlockedText } from '../model/use-blocked-text'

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
 * 메뉴 한 줄: 범주색 아이콘 + 굵은 제목 + 회색 키워드 요약. 정적 카탈로그 + 기능 상태만으로 그린다(건수·"N곳" 같은 데이터 문구를 두지 않는다).
 * 키워드는 제목 아래 보조 줄이다. 토스 전체 탭은 오른쪽에 두지만 우리 행은 아이콘(40)·화살표·좌우 여백을 늘 가져 360 폭에서
 * 제목 + 키워드 칸이 약 188px뿐이라, 오른쪽에 두면 제목이 짜부라져 꺾인다(값 칸은 줄지 않는 금액용 자리). 아래 줄이면 큰 글씨에서도
 * 말줄임 없이 토큰 단위로 줄바꿈된다.
 * 막힌 항목도 숨기지 않고 누를 수 있다(disabled 금지): 글자는 보통 색 그대로(대비 유지, `ListRow muted`를 쓰지 않는다), 아이콘만 흐리게,
 * 보조 줄은 키워드 대신 배지(+이유), 오른쪽 화살표, 누르면 이유 시트. 배지는 늘 제목 아래 줄이다(제목 길이에 따라 자리가 바뀌지 않게).
 */
export function MenuRow({ item, status, to, onPress }: MenuRowProps) {
  const t = useT()
  const text = useBlockedText()
  const title = t(item.titleKey)
  const reason = blockedReason(status)
  const keywords = item.keywords && <MetaLine items={item.keywords.map((key) => t(key))} />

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
        iconTone={item.tone}
        title={title}
        description={keywords}
        href={item.href}
        trailing={<ToolIcon icon={ExternalLink} className="text-muted-foreground" />}
        aria-label={t('menu.externalLinkLabel', { title })}
      />
    )
  }

  if (!reason) {
    const shared = { icon: item.icon, iconTone: item.tone, title, description: keywords }
    if (to) return <ListRow {...shared} to={to} />
    // 액션은 다른 화면을 여는 것(설정)만 화살표를 단다. 그 자리에서 끝나는 동작(로그아웃)은 화살표 없음.
    const chevron = item.kind === 'action' && MENU_ACTIONS[item.action].opensScreen
    return <ListRow {...shared} onClick={onPress} chevron={chevron} />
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

/**
 * 기능 상태 응답 전의 행: 실제 행과 같은 `ListRow`·제목·키워드·화살표 자리에 글자만 자리표시로 칠한다(`SkeletonInline`).
 * 제목·키워드는 정적 카탈로그라 줄 수가 실제 행과 같다(예전 막대 한 줄 자리표시는 두 줄 키워드·큰 글씨 제목보다 낮아 응답 때 아래 묶음이 밀렸다).
 * 응답 뒤 달라질 수 있는 것은 막힌 행의 보조 줄(배지 + 이유)뿐이다. 외부 항목은 기능 상태와 상관없어 실제 행 그대로 그린다.
 * 응답 전에는 누를 수 없다: 막힌 항목이면 이동 대신 이유 시트여야 해서 상태를 모르는 채로 동작을 두지 않는다.
 */
export function MenuRowPlaceholder({ item, to }: { item: MenuItem; to?: string }) {
  const t = useT()
  // 실제 행과 화살표 유무가 같아야 제목 칸 폭이 같다(넓은 창 두 칸에서 옆 칸을 여는 화면 행은 화살표가 없다).
  const opensInDetailPane = useOpensInDetailPane(to)
  if (item.kind === 'external') return <MenuRow item={item} status="available" />
  const chevron = item.kind === 'page' ? !opensInDetailPane : MENU_ACTIONS[item.action].opensScreen
  return (
    <ListRow
      leading={<Skeleton className="size-10" />}
      title={<SkeletonInline>{t(item.titleKey)}</SkeletonInline>}
      description={
        item.keywords && (
          // 키워드 사이 가운뎃점도 감춘다(글자색 투명): 막대만 보이게.
          <MetaLine
            className="text-transparent"
            items={item.keywords.map((key) => (
              <SkeletonInline key={key}>{t(key)}</SkeletonInline>
            ))}
          />
        )
      }
      chevron={chevron}
    />
  )
}
