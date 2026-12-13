import type { ReactNode } from 'react'

import { useT } from '@/shared/i18n'
import { addDays, todayKey } from '@/shared/lib/date'
import { formatDateGroupHeading } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'

import { MetaLine } from './meta-line'

/**
 * 날짜별 묶음 제목(`h2`: 화면 제목 `h1` 바로 아래 단계): "오늘 · 11월 29일 일요일" + 오른쪽 요약(그날 합계·건수). 카드 바깥 위에 둔다.
 * `dateKey`는 `groupByDay`(shared/lib/date)가 만든 한국 날짜 키(YYYY-MM-DD).
 * 한 줄에 안 들어가면(좁은 화면·큰 글씨) 요약을 다음 줄 오른쪽으로 내린다: 제목 칸 최소 10rem(rem이라 글자와 같이 커짐)을
 * 지키므로 금액 옆에서 제목이 한 단어씩 꺾이지 않는다(목록 요약 줄과 같은 방식).
 */
export function DateGroupHeader({ dateKey, summary }: { dateKey: string; summary?: ReactNode }) {
  const t = useT()
  const locale = useLocale()
  const today = todayKey()
  const relative = dateKey === today ? t('date.today') : dateKey === addDays(today, -1) ? t('date.yesterday') : null
  const heading = formatDateGroupHeading(dateKey, locale)

  return (
    <div className="flex flex-wrap items-end gap-x-2 gap-y-0.5 px-1 pt-2">
      <h2 className="min-w-0 flex-[1_1_10rem] text-sm font-semibold text-muted-foreground">
        {/* "오늘 · 11월 29일 일요일": 큰 글씨에서 꺾여도 다음 줄이 점으로 시작하지 않게 MetaLine으로 잇는다. */}
        <MetaLine items={[relative, heading]} />
      </h2>
      {summary && <div className="ml-auto shrink-0 text-sm text-muted-foreground tabular-nums">{summary}</div>}
    </div>
  )
}
