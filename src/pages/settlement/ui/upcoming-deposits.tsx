import { CalendarClock } from 'lucide-react'

import type { SettlementCalendar } from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { formatDayHeading } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card, CardTitle } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { SampleBadge } from '@/shared/ui/sample-badge'

/** 대표 카드의 다음 입금 뒤로 이어지는 입금 예정(가까운 날부터). 없으면 카드를 두지 않는다. */
export function UpcomingDeposits({ days }: { days: SettlementCalendar['days'] }) {
  const t = useT()
  const locale = useLocale()
  if (days.length === 0) return null
  return (
    <Card padding="none" className="gap-0 pt-6 pb-2">
      <div className="px-6">
        <CardTitle action={<SampleBadge />}>{t('settleHome.upcoming')}</CardTitle>
      </div>
      <RowList>
        {days.map((day) => (
          <li key={day.date}>
            <ListRow
              icon={CalendarClock}
              iconTone="indigo"
              title={formatDayHeading(day.date, locale)}
              description={t('settle.count', { count: day.count })}
              value={<Amount value={day.scheduled} />}
            />
          </li>
        ))}
      </RowList>
    </Card>
  )
}
