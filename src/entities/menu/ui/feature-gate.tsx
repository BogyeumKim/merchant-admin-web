import type { ReactNode } from 'react'
import { Ban, EyeOff, CirclePause, type LucideIcon } from 'lucide-react'

import { useFeatureGate, type FeatureKey, type FeatureStatus } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'

import { blockedReason, type BlockedReason } from '../model/availability'
import { findPageMenuItem, tabRootPath, type TabId } from '../model/catalog'

const ICON: Record<BlockedReason, LucideIcon> = {
  unavailable: Ban,
  suspended: CirclePause,
  notApplicable: EyeOff,
}

/**
 * 쓸 수 없는 기능 안내(인라인). 메뉴의 안내 시트와 같은 `unavailable.*` 문구를 쓴다.
 * notApplicable은 목록에 없는 메뉴를 URL로 직접 연 경우다: "이 가맹점에서는 쓰지 않는 메뉴예요".
 * 상태 → 문구 대응은 여기 한 곳이다(상태 모델이 바뀌면 이 컴포넌트와 `useFeatureGate`만 고친다).
 */
export function FeatureUnavailableNotice({ status }: { status: FeatureStatus }) {
  const t = useT()
  const reason = blockedReason(status)
  if (!reason) return null
  return (
    <Card padding="none">
      <EmptyState
        icon={ICON[reason]}
        title={t(`unavailable.${reason}.title`)}
        description={t(`unavailable.${reason}.body`)}
      />
    </Card>
  )
}

type FeatureGateProps = {
  feature: FeatureKey
  /** 사용할 수 있을 때만 그린다(막힌 계정에는 폼·목록이 보이지 않게). */
  children: ReactNode
  /** 로딩·오류·안내를 감쌀 틀(예: `PageContent`, 화면 전체 틀). `children`이 자기 틀을 가질 때 쓴다. */
  frame?: (content: ReactNode) => ReactNode
}

/**
 * 화면 본문을 기능 상태로 감싼다. 메뉴에서는 이미 숨기거나 막았지만 URL로 바로 들어오는 경우를 위해
 * 화면 안에서도 같은 판단(`useFeatureGate` → `resolveAccountFeature`)을 한다.
 */
export function FeatureGate({ feature, children, frame = (content) => content }: FeatureGateProps) {
  const gate = useFeatureGate(feature)

  if (gate.error) return frame(<ErrorState error={gate.error} onRetry={gate.refetch} />)
  if (gate.status === null) return frame(<ListSkeleton rows={3} />)
  if (!gate.available) return frame(<FeatureUnavailableNotice status={gate.status} />)
  return <>{children}</>
}

/**
 * 메뉴 항목(`/<tab>/<menuId>` 또는 그 아래 항목 상세)을 카탈로그의 `requires`로 감싼다.
 * 막혔으면 그 메뉴 제목의 화면 틀 안에 안내를 그리고, 기능 조건이 없는 메뉴는 그대로 통과한다.
 * 화면 파일마다 게이트를 다는 대신 탭의 화면 선택 함수에서 한 번 감싼다.
 */
export function MenuItemGate({
  tab,
  menuId,
  backTo = tabRootPath(tab),
  children,
}: {
  tab: TabId
  menuId: string | undefined
  /** 막혔을 때 뒤로 갈 곳(히스토리가 없을 때). 기본은 탭 루트. */
  backTo?: string
  children: ReactNode
}) {
  const t = useT()
  const item = findPageMenuItem(tab, menuId)
  if (!item?.requires) return <>{children}</>
  return (
    <FeatureGate
      feature={item.requires}
      frame={(content) => (
        <Page>
          <PageHeader title={t(item.titleKey)} backTo={backTo} />
          <PageContent>{content}</PageContent>
        </Page>
      )}
    >
      {children}
    </FeatureGate>
  )
}
