import type { ReactNode } from 'react'

import { useT } from '@/shared/i18n'
import { addDays, todayKey } from '@/shared/lib/date'
import { formatDayHeading } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'

/**
 * 날짜별 묶음 제목: "오늘 · 11월 29일 (일)" + 오른쪽 요약(그날 합계·건수). 카드 바깥 위에 둔다.
 * `dateKey`는 `groupByDay`(shared/lib/date)가 만든 한국 날짜 키(YYYY-MM-DD).
 */
export function DateGroupHeader({ dateKey, summary }: { dateKey: string; summary?: ReactNode }) {
  const t = useT()
  const locale = useLocale()
  const today = todayKey()
  const relative = dateKey === today ? t('date.today') : dateKey === addDays(today, -1) ? t('date.yesterday') : null
  const heading = formatDayHeading(dateKey, locale)

  return (
    <div className="flex items-end gap-2 px-1 pt-2">
      <h3 className="min-w-0 flex-1 text-sm font-semibold text-muted-foreground">
        {relative ? `${relative} · ${heading}` : heading}
      </h3>
      {summary && <div className="shrink-0 text-sm text-muted-foreground tabular-nums">{summary}</div>}
    </div>
  )
}
