import type { SalesOverview } from '@/entities/sales-report'
import { useT } from '@/shared/i18n'
import { todayKey } from '@/shared/lib/date'
import { formatMonthDay, formatWeekday } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { BarChart, useAmountFormat } from '@/shared/ui/chart'

/** 대표 카드 안 최근 7일 막대. 오늘 막대를 강조하고 누르면 그날 금액을 읽는다. 차트 라이브러리를 늦게 받으려고 파일을 나눴다. */
export default function SalesHeroChart({ days }: { days: SalesOverview['weeklySales'] }) {
  const t = useT()
  const locale = useLocale()
  const format = useAmountFormat()
  const today = todayKey()
  return (
    <BarChart
      compact
      data={days.map((day) => ({
        key: day.date,
        tick: formatWeekday(day.date, locale, 'narrow'),
        label:
          day.date === today
            ? t('date.today')
            : t('report.recent.dayLabel', {
                date: formatMonthDay(day.date, locale),
                weekday: formatWeekday(day.date, locale),
              }),
        value: day.amount,
      }))}
      highlightIndex={days.length - 1}
      format={format}
      label={t('report.recent.title')}
    />
  )
}
