import type { Locale } from '@/shared/bridge'
import type { Translate } from '@/shared/i18n'
import { todayKey, type PeriodPreset } from '@/shared/lib/date'
import { formatNumber, formatWon } from '@/shared/lib/format'

import type { ListKind } from './list-kind'
import type { ListConditions, Period } from './use-list-conditions'

/**
 * 요약 줄의 기간 글자("최근 7일"). 토글 글자("7일")와 다르다.
 * `week`는 지난 달력 주가 아니라 오늘 포함 7일이라 "지난주"가 아닌 "최근 7일"로 쓴다. `month`도 en "Last month"는
 * 지난달(달력 달)로 읽혀 "Past month"로 쓴다. 값(`week`·`month`)은 앱 딥링크가 쓰므로 그대로 둔다.
 */
const PRESET_SUMMARY = {
  today: 'txList.period.summary.today',
  week: 'txList.period.summary.week',
  month: 'txList.period.summary.month',
  threeMonths: 'txList.period.summary.threeMonths',
} as const satisfies Record<PeriodPreset, string>

/** 토글 글자. */
export const PRESET_LABEL = {
  today: 'tx.period.today',
  week: 'tx.period.week',
  month: 'tx.period.month',
  threeMonths: 'tx.period.threeMonths',
} as const satisfies Record<PeriodPreset, string>

/** 날짜 키 → ko "11.28", en "11/28". 올해가 아니면 연도를 붙인다("2025.11.28"). */
function shortDate(key: string, locale: Locale, thisYear: string): string {
  const [year = '', month = '', day = ''] = key.split('-')
  const separator = locale === 'ko' ? '.' : '/'
  const parts = year === thisYear ? [month, day] : [year, month, day]
  return parts.join(separator)
}

export function periodText(t: Translate, locale: Locale, period: Period): string {
  if (period.type === 'preset') return t(PRESET_SUMMARY[period.preset])
  const thisYear = todayKey().slice(0, 4)
  return t('txList.period.range', {
    from: shortDate(period.from, locale, thisYear),
    to: shortDate(period.to, locale, thisYear),
  })
}

/** "1,000~5,000원", "1,000원 이상", "5,000원 이하". 금액 조건이 없으면 `null`. */
export function amountText(t: Translate, locale: Locale, { min, max }: Pick<ListConditions, 'min' | 'max'>) {
  if (min !== null && max !== null) {
    return t('txList.amount.between', { min: formatNumber(min, locale), max: formatWon(max, locale) })
  }
  if (min !== null) return t('txList.amount.atLeast', { amount: formatWon(min, locale) })
  if (max !== null) return t('txList.amount.atMost', { amount: formatWon(max, locale) })
  return null
}

/**
 * 요약 한 줄 조각: 기간 · 가맹점(고를 수 있을 때만) · 상태 · 결제수단 · 금액. 기본값인 상태·결제수단·금액은 뺀다.
 * 기간은 기본값이어도 늘 보인다(무엇을 보고 있는지 알려 주는 첫 정보).
 */
export function summaryParts(
  t: Translate,
  locale: Locale,
  kind: ListKind,
  conditions: ListConditions,
  selectable: boolean,
): string[] {
  const status = kind.statuses.find((option) => option.value === conditions.status)
  const method = kind.methods.find((option) => option.value === conditions.method)
  return [
    periodText(t, locale, conditions.period),
    selectable ? (conditions.scope?.name ?? t('txList.scope.all')) : null,
    status ? t(status.label) : null,
    method ? t(method.label) : null,
    amountText(t, locale, conditions),
  ].filter((part): part is string => part !== null)
}
