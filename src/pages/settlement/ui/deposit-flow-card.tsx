import type { SettlementCalendarAmounts } from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { Amount } from '@/shared/ui/amount'
import { Card, CardTitle } from '@/shared/ui/card'
import { ShareChart } from '@/shared/ui/chart/share-chart'
import { SampleBadge } from '@/shared/ui/sample-badge'
import { SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

/** 상태 순서·색 고정. 달력 표시(●완료 ○예정 ◆보류)와 같은 색이다. */
const FLOW = [
  { key: 'paid', tone: 'third' },
  { key: 'scheduled', tone: 'primary' },
  { key: 'held', tone: 'comparison' },
] as const

type DepositFlowCardProps = {
  /** 그 달 합계. 응답 전 `undefined`, 못 받음 `null`. */
  totals: SettlementCalendarAmounts | null | undefined
  className?: string
}

/** 이번 달 입금 흐름: 완료·예정·보류가 얼마씩인지 한 줄 막대와 금액으로. */
export function DepositFlowCard({ totals, className }: DepositFlowCardProps) {
  const t = useT()
  return (
    <Card className={className}>
      <CardTitle action={<SampleBadge />}>{t('settleHome.flow')}</CardTitle>
      {totals ? (
        <ShareChart
          data={FLOW.map(({ key, tone }) => ({ key, tone, label: t(`settle.cal.${key}`), value: totals[key] }))}
          renderValue={(value) => <Amount value={value} />}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="h-4 rounded-full bg-muted" />
          <ul className="flex flex-col gap-3 text-sm">
            {FLOW.map(({ key }) => (
              <li key={key} className="flex justify-between gap-4">
                <span className="font-medium">{t(`settle.cal.${key}`)}</span>
                {totals === null ? <ValueUnavailable /> : <SkeletonText size="sm" className="w-24" />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
