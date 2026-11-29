import type { LucideIcon } from 'lucide-react'

import { useT } from '@/shared/i18n'
import type { PeriodPreset } from '@/shared/lib/date'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'

type ListEmptyProps = {
  icon: LucideIcon
  title: string
  /** `useListFilters` 결과. 필드 정의와 무관하게 초기화·기간 변경만 쓴다. */
  state: {
    activeCount: number
    merchantId: string | undefined
    period: PeriodPreset
    reset: () => void
    update: (next: { period: PeriodPreset }) => void
  }
}

/**
 * 목록 빈 결과. 다음 행동을 하나 준다: 필터가 걸려 있으면 [필터 초기화], 아니면 [3개월로 보기](이미 3개월이면 없음).
 */
export function ListEmpty({ icon, title, state }: ListEmptyProps) {
  const t = useT()
  const filtered = state.activeCount > 0 || state.merchantId !== undefined

  const action = filtered ? (
    <Button variant="secondary" onClick={state.reset}>
      {t('tx.list.resetFilters')}
    </Button>
  ) : state.period !== 'threeMonths' ? (
    <Button variant="secondary" onClick={() => state.update({ period: 'threeMonths' })}>
      {t('tx.list.expandPeriod')}
    </Button>
  ) : undefined

  return (
    <EmptyState
      icon={icon}
      title={title}
      description={filtered ? t('tx.list.emptyFiltered') : undefined}
      action={action}
    />
  )
}
