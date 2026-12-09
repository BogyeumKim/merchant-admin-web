import { useT, type MessageKey } from '@/shared/i18n'
import { todayKey } from '@/shared/lib/date'
import { formatDate, formatNumber } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Badge } from '@/shared/ui/badge'
import { CARD_DIVIDER_CLASS, Section } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'

import { daysBetween, upcomingVatFilings, type VatFiling, type VatFilingKind } from '../lib/vat-schedule'

const TITLE = {
  prelim1: 'settle.vat.schedule.prelim1',
  final1: 'settle.vat.schedule.final1',
  prelim2: 'settle.vat.schedule.prelim2',
  final2: 'settle.vat.schedule.final2',
} as const satisfies Record<VatFilingKind, MessageKey>

const TARGET: Record<VatFilingKind, MessageKey> = {
  prelim1: 'settle.vat.schedule.prelim1.target',
  final1: 'settle.vat.schedule.final1.target',
  prelim2: 'settle.vat.schedule.prelim2.target',
  final2: 'settle.vat.schedule.final2.target',
}

const NOTES: readonly MessageKey[] = [
  'settle.vat.schedule.note.holiday',
  'settle.vat.schedule.note.notice',
  'settle.vat.schedule.note.simplified',
  'settle.vat.schedule.note.hometax',
]

/**
 * 신고 기간 안내: 오늘부터 다가오는 신고 4개를 마감 순으로(첫 행 = 다음 마감, D-day 배지로 강조).
 * 고른 연도·기수와 상관없이 늘 오늘 기준이다(지난 기간 자료를 보는 중에도 다음 할 일을 알려 준다).
 * 값 칸을 두지 않고 기간·대상을 제목 아래 줄로 쌓는다(큰 글씨·영어에서 오른쪽 칸이 제목을 누르지 않게).
 */
export function VatFilingSchedule() {
  const t = useT()
  const today = todayKey()
  const filings = upcomingVatFilings(today)

  return (
    <Section title={t('settle.vat.schedule.title')} padding="none">
      <RowList inset="none" className="py-2">
        {filings.map((filing, index) => (
          <li key={`${filing.taxYear}-${filing.kind}`}>
            <FilingRow filing={filing} today={today} next={index === 0} />
          </li>
        ))}
      </RowList>
      <ul
        className={cn(
          CARD_DIVIDER_CLASS,
          'flex list-disc flex-col gap-1 py-4 pr-6 pl-10 text-sm text-muted-foreground',
        )}
      >
        {NOTES.map((note) => (
          <li key={note}>{t(note)}</li>
        ))}
      </ul>
    </Section>
  )
}

function FilingRow({ filing, today, next }: { filing: VatFiling; today: string; next: boolean }) {
  const t = useT()
  const locale = useLocale()
  const range = t('settle.vat.schedule.range', {
    from: formatDate(filing.start, locale),
    to: formatDate(filing.end, locale),
  })
  return (
    <ListRow
      title={t(TITLE[filing.kind], { year: filing.taxYear })}
      badge={next ? <DeadlineBadge filing={filing} today={today} /> : undefined}
      description={
        <>
          <span className="block tabular-nums">{range}</span>
          <span className="block">{t(TARGET[filing.kind])}</span>
        </>
      }
    />
  )
}

/** 다음 마감 배지: 신고 기간 중이면 "신고 기간 · D-n", 마감 당일은 "오늘 마감", 그 전은 "다음 마감 D-n". */
function DeadlineBadge({ filing, today }: { filing: VatFiling; today: string }) {
  const t = useT()
  const locale = useLocale()
  const days = daysBetween(today, filing.end)
  const text =
    days === 0
      ? t('settle.vat.schedule.dueToday')
      : t(today >= filing.start ? 'settle.vat.schedule.open' : 'settle.vat.schedule.next', {
          days: formatNumber(days, locale),
        })
  return <Badge tone="warning">{text}</Badge>
}
