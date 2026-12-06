import { useState } from 'react'

import { useT } from '@/shared/i18n'
import { formatMonthLabel, formatMonthName } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { PeriodPickerSheet, type PeriodPickerGroup } from '@/shared/ui/period-picker-sheet'
import { PeriodStepper } from '@/shared/ui/period-stepper'

import { addMonthKey, formatMonth } from '../lib/settlement-format'

type MonthStepperProps = {
  /** 보고 있는 달(`YYYY-MM`) */
  month: string
  /** 고를 수 있는 가장 이른 달 */
  minMonth: string
  /** 이번 달(달 이름에 연도를 붙일지 정한다). */
  currentMonth: string
  /** 고를 수 있는 가장 늦은 달. 없으면 이번 달(▶가 이번 달에서 멈춘다). */
  maxMonth?: string
  /** 마지막 달에서 ▶ 아래에 보일 이유. 없으면 "이번 달까지 볼 수 있어요". 아직 모르면(불러오는 중) `null`로 숨긴다. */
  nextBlockedNote?: string | null
  onChange: (month: string) => void
}

/**
 * 정산 탭 월 단위 화면(정산 달력·입금 리포트)의 "◀ 12월 ▶". 가운데 달을 누르면 연·월 격자 시트가 열리고,
 * 고르면 바로 닫히며 적용된다. 마지막 달에서는 ▶가 흐리고 그 이유가 달 아래에 보인다.
 */
export function MonthStepper({
  month,
  minMonth,
  currentMonth,
  maxMonth = currentMonth,
  nextBlockedNote,
  onChange,
}: MonthStepperProps) {
  const t = useT()
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const label = formatMonthLabel(month, locale, currentMonth)

  return (
    <>
      <PeriodStepper
        label={label}
        prevLabel={t('settle.report.prevMonth')}
        nextLabel={t('settle.report.nextMonth')}
        canPrev={month > minMonth}
        canNext={month < maxMonth}
        onPrev={() => onChange(addMonthKey(month, -1))}
        onNext={() => onChange(addMonthKey(month, 1))}
        onPick={() => setOpen(true)}
        pickerLabel={t('settle.period.pickMonthLabel', { period: formatMonth(month, locale) })}
        nextBlockedNote={
          nextBlockedNote === undefined ? t('settle.period.latestMonth') : (nextBlockedNote ?? undefined)
        }
      />
      <PeriodPickerSheet
        open={open}
        onOpenChange={setOpen}
        title={t('settle.period.pickMonth')}
        description={t('settle.period.pickHint')}
        groups={yearGroups(
          minMonth,
          maxMonth,
          (year) => t('settle.period.year', { year }),
          (key) => formatMonthName(key, locale, 'short'),
        )}
        value={month}
        onSelect={(next) => {
          setOpen(false)
          if (next !== month) onChange(next)
        }}
      />
    </>
  )
}

/** 최근 연도부터 연도마다 1~12월 칸. 범위 밖 달(앞으로 올 달, 조회 시작 전)은 흐리게 둔다. */
function yearGroups(
  minMonth: string,
  maxMonth: string,
  yearLabel: (year: number) => string,
  monthLabel: (monthKey: string) => string,
): PeriodPickerGroup[] {
  const groups: PeriodPickerGroup[] = []
  for (let year = Number(maxMonth.slice(0, 4)); year >= Number(minMonth.slice(0, 4)); year -= 1) {
    groups.push({
      label: yearLabel(year),
      options: Array.from({ length: 12 }, (_, index) => {
        const key = `${year}-${String(index + 1).padStart(2, '0')}`
        return { value: key, label: monthLabel(key), disabled: key < minMonth || key > maxMonth }
      }),
    })
  }
  return groups
}
