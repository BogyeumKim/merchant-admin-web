// 2026-12-06 레퍼런스(토스·SOL·당근) 다듬기 전 화면. 비교용으로만 남기고 어디서도 import하지 않는다.
import type { SettlementCalendar } from '@/entities/settlement'
import { useT, type MessageKey } from '@/shared/i18n'
import { formatCompactApprox, formatDayHeading, weekdayNames } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useHideAmounts, useLocale } from '@/shared/model/prefs-store'

type CalendarDay = SettlementCalendar['days'][number]

/**
 * 날짜 칸 표시 종류. 한 날에 여럿이면 보류 → 예정 → 완료 순으로 하나만 고른다(손이 가야 하는 것을 먼저).
 * 칸 안 금액도 이 종류의 금액만 쓴다: 보류 표시 칸에 그날 전체 입금을 적으면 위 합계 카드의 "보류" 금액과 어긋난다
 * (같은 날 다른 가맹점은 입금 완료). 그날의 나머지 입금은 날짜를 누르면 아래 목록에 나온다.
 */
export type DepositMarkKind = 'held' | 'scheduled' | 'paid'

const markOf = (day: CalendarDay): DepositMarkKind => (day.held > 0 ? 'held' : day.scheduled > 0 ? 'scheduled' : 'paid')

/**
 * 종류마다 모양이 다르다(색만으로 나누지 않음): 완료 = 꽉 찬 원, 예정 = 빈 원, 보류 = 마름모(위험색).
 * 합계 카드의 이름 앞에도 같은 표시를 둬서 범례를 따로 두지 않는다.
 */
const MARK_CLASS: Record<DepositMarkKind, string> = {
  paid: 'rounded-full bg-foreground',
  scheduled: 'rounded-full border-[1.5px] border-foreground',
  held: 'rotate-45 bg-destructive',
}

/** 칸 안 짧은 금액 색. 예정은 아직 들어오지 않은 돈이라 한 단계 흐리게, 보류는 위험색. */
const AMOUNT_CLASS: Record<DepositMarkKind, string> = {
  paid: 'text-foreground',
  scheduled: 'text-muted-foreground',
  held: 'text-destructive',
}

const MARK_LABEL: Record<DepositMarkKind, MessageKey> = {
  paid: 'settle.cal.paid',
  scheduled: 'settle.cal.scheduled',
  held: 'settle.cal.held',
}

/** 오늘 칸의 입금예정은 정산 배지와 같이 "오늘 입금 예정"으로 읽는다(아직 들어오지 않은 돈이라 표시는 ○ 그대로). */
const markLabelOf = (kind: DepositMarkKind, isToday: boolean): MessageKey =>
  kind === 'scheduled' && isToday ? 'settle.status.dueToday' : MARK_LABEL[kind]

function DepositMark({ kind }: { kind: DepositMarkKind }) {
  return <span aria-hidden className={cn('inline-block size-1.5 shrink-0', MARK_CLASS[kind])} />
}

/** 표시 + 이름(합계 카드 줄 이름). 달력 칸과 같은 표시라 범례를 겸한다. */
export function DepositMarkLabel({ kind }: { kind: DepositMarkKind }) {
  const t = useT()
  return (
    <span className="inline-flex items-center gap-2">
      <DepositMark kind={kind} />
      {t(MARK_LABEL[kind])}
    </span>
  )
}

/** 월 키 → 일요일 시작 주 배열. 달 밖 칸은 `null`. 날짜 키는 UTC로 계산한다(기기 시간대 영향 없음). */
function weeksOf(month: string): (string | null)[][] {
  const [year = 1970, mon = 1] = month.split('-').map(Number)
  const lead = new Date(Date.UTC(year, mon - 1, 1)).getUTCDay()
  const length = new Date(Date.UTC(year, mon, 0)).getUTCDate()
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`),
  ]
  while (cells.length % 7 !== 0) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7))
}

type MonthCalendarProps = {
  month: string
  today: string
  selected: string | null
  days: readonly CalendarDay[]
  onSelect: (date: string) => void
  /** 표 이름(예: "2026년 12월 정산 달력") */
  label: string
}

/**
 * 한 달 달력(일요일 시작). 칸 = 날짜 + 표시(●완료 ○예정 ◆보류) + 그날 합계 어림 금액 하나(ko "1901만", en "19M").
 * react-day-picker(shadcn Calendar)는 칸이 정사각형 고정 크기라 금액 줄을 넣을 수 없어 표로 직접 그린다.
 * - 칸에는 금액을 하나만 둔다(완료·예정·보류 합). 종류별 금액은 위 합계 카드와 아래 그날 내역이 정확히 알려 준다.
 * - 어림 금액은 칸 자기 폭(컨테이너 쿼리, rem)이 가장 긴 표기("9999만" 약 2.45rem)에 양옆 틈을 더한 2.75rem 이상일 때만 보인다.
 *   모자라면(좁은 폰·큰 글씨) 표시만 남긴다: 금액이 칸 밖으로 넘쳐 옆 칸 금액과 붙어 읽히는 일("1900.5만3628.2만")이 없게.
 *   화면 폭이 아니라 칸 폭으로 재므로 넓은 창 두 칸·큰 글씨(rem이 커짐)에도 같은 규칙이 맞는다.
 * - 금액 숨기기(prefs)여도 표시만 남긴다.
 * - 모든 날짜가 버튼이다(입금 없는 날도 눌러 "입금 없음"을 확인). 스크린리더는 "12월 3일 (목), 입금 예정"처럼 읽고
 *   금액은 읽지 않는다(숨기기 설정을 지키고, 정확한 금액은 아래 내역이 읽는다).
 */
export function MonthCalendar({ month, today, selected, days, onSelect, label }: MonthCalendarProps) {
  const t = useT()
  const locale = useLocale()
  const hideAmounts = useHideAmounts()
  const byDate = new Map(days.map((day) => [day.date, day]))

  return (
    <table className="w-full table-fixed border-collapse" aria-label={label}>
      <thead>
        <tr>
          {weekdayNames(locale).map((name) => (
            <th key={name.long} scope="col" className="pb-1 text-xs font-medium text-muted-foreground">
              <span aria-hidden>{name.narrow}</span>
              <span className="sr-only">{name.long}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeksOf(month).map((week) => (
          <tr key={week.find((date) => date !== null) ?? month}>
            {week.map((date, index) => {
              if (date === null) return <td key={`empty-${index}`} />
              const day = byDate.get(date)
              const mark = day ? markOf(day) : null
              const isToday = date === today
              const heading = formatDayHeading(date, locale)
              return (
                <td key={date} className="p-0 align-top">
                  <button
                    type="button"
                    onClick={() => onSelect(date)}
                    aria-pressed={date === selected}
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={
                      mark
                        ? t('settle.cal.dayLabel', { date: heading, status: t(markLabelOf(mark, isToday)) })
                        : heading
                    }
                    className={cn(
                      '@container flex min-h-14 w-full flex-col items-center gap-1 rounded-xl py-1.5 transition-colors outline-none hover:bg-muted/60 active:bg-muted',
                      date === selected && 'bg-secondary hover:bg-secondary',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex size-7 items-center justify-center rounded-full text-sm tabular-nums',
                        isToday && 'bg-ink font-bold text-card',
                        date === selected && !isToday && 'font-bold',
                      )}
                    >
                      {Number(date.slice(8))}
                    </span>
                    {day && mark && (
                      <>
                        <DepositMark kind={mark} />
                        {!hideAmounts && (
                          <span
                            className={cn(
                              'text-xs tracking-tight whitespace-nowrap tabular-nums @max-[2.75rem]:hidden',
                              AMOUNT_CLASS[mark],
                            )}
                          >
                            {formatCompactApprox(day[mark], locale)}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
