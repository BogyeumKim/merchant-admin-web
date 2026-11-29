import type { ReactNode } from 'react'
import { Ban } from 'lucide-react'

import { useFeatureGate, type FeatureStatus, type MerchantFeature } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListSkeleton } from '@/shared/ui/skeleton'

import { availabilityReason } from '../model/availability'

/**
 * 미사용 안내(인라인). 메뉴의 안내 시트와 같은 `unavailable.*` 문구를 쓴다.
 * 상태 → 문구 대응은 여기 한 곳이다(상태 모델이 바뀌면 이 컴포넌트와 `useFeatureGate`만 고친다).
 */
export function FeatureUnavailableNotice({ status }: { status: FeatureStatus }) {
  const t = useT()
  const reason = availabilityReason(status)
  if (!reason) return null
  return (
    <Card padding="none">
      <EmptyState icon={Ban} title={t(`unavailable.${reason}.title`)} description={t(`unavailable.${reason}.body`)} />
    </Card>
  )
}

type FeatureGateProps = {
  feature: MerchantFeature
  /** 사용할 수 있을 때만 그린다(미사용 계정에는 폼·목록이 보이지 않게). */
  children: ReactNode
  /** 로딩·오류·미사용 안내를 감쌀 틀(예: `PageContent`). `children`이 자기 틀을 가질 때 쓴다. */
  frame?: (content: ReactNode) => ReactNode
}

/**
 * 화면 본문을 기능 사용 여부로 감싼다. 메뉴에서는 이미 막혀 있지만 URL로 바로 들어오는 경우를 위해
 * 화면 안에서도 같은 판단(`useFeatureGate` → `resolveFeatureStatus`)을 한다.
 */
export function FeatureGate({ feature, children, frame = (content) => content }: FeatureGateProps) {
  const gate = useFeatureGate(feature)

  if (gate.error) return frame(<ErrorState error={gate.error} onRetry={gate.refetch} />)
  if (gate.status === null) return frame(<ListSkeleton rows={3} />)
  if (!gate.available) return frame(<FeatureUnavailableNotice status={gate.status} />)
  return <>{children}</>
}
