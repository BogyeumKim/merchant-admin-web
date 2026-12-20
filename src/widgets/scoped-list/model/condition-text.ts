import type { SortOrder } from '@/shared/api'
import type { Locale } from '@/shared/bridge'
import type { Translate } from '@/shared/i18n'
import { todayKey, type PeriodPreset } from '@/shared/lib/date'
import { formatMonthLabel, formatNumber, formatWon } from '@/shared/lib/format'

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
  if (period.type === 'month') return formatMonthLabel(period.month, locale, todayKey())
  const thisYear = todayKey().slice(0, 4)
  return t('txList.period.range', {
    from: shortDate(period.from, locale, thisYear),
    to: shortDate(period.to, locale, thisYear),
  })
}

/** "1,000~5,000원", "1,000원 이상", "5,000원 이하". 금액 조건이 없으면 `null`. */
function amountText(t: Translate, locale: Locale, { min, max }: Pick<ListConditions, 'min' | 'max'>) {
  if (min !== null && max !== null) {
    return t('txList.amount.between', { min: formatNumber(min, locale), max: formatWon(max, locale) })
  }
  if (min !== null) return t('txList.amount.atLeast', { amount: formatWon(min, locale) })
  if (max !== null) return t('txList.amount.atMost', { amount: formatWon(max, locale) })
  return null
}

/** 정렬 글자(시트 선택지와 요약 줄이 같은 말을 쓴다). */
export const SORT_LABEL = {
  latest: 'txList.sort.latest',
  oldest: 'txList.sort.oldest',
} as const satisfies Record<SortOrder, string>

/** 고른 상태(선택지 순서)·결제수단 선택지(기본값 "전체"면 상태는 빈 목록, 결제수단은 빠진다). */
function pickedOptions(kind: ListKind, conditions: ListConditions) {
  return {
    method: kind.methods.find((option) => option.value === conditions.method),
    statuses: kind.statuses.filter((option) => conditions.statuses.includes(option.value)),
  }
}

/**
 * 여러 상태를 한 조각으로("취소, 부분 취소"). 요약 줄의 조각 구분(" · ")과 겹치지 않게 쉼표로 잇는다.
 * 고른 것이 없으면 `null`.
 */
const joinLabels = (labels: readonly string[]) => (labels.length > 0 ? labels.join(', ') : null)

/**
 * 요약 한 줄 조각(SOL "3개월 · 전체 · 최신순"): 기간 · 가맹점(고를 수 있을 때만) · 거른 조건(없으면 "전체") · 정렬(고를 수 있을 때만).
 * 고른 값이 그대로 보인다: 결제수단·상태·금액을 고르면 "전체" 대신 그 값들이 들어간다(상태가 탭이면 상태는 빼고,
 * 상태 여러 개는 한 조각 "취소, 부분 취소").
 */
export function summaryParts(
  t: Translate,
  locale: Locale,
  kind: ListKind,
  conditions: ListConditions,
  selectable: boolean,
): string[] {
  const { method, statuses } = pickedOptions(kind, conditions)
  const filters = [
    method ? t(method.label) : null,
    // 탭으로 고르는 상태는 탭이 이미 보여 주므로 요약 줄에 되풀이하지 않는다.
    kind.statusInTabs ? null : joinLabels(statuses.map((status) => t(status.label))),
    amountText(t, locale, conditions),
  ].filter((part): part is string => part !== null)
  return [
    periodText(t, locale, conditions.period),
    ...(selectable ? [conditions.scope?.name ?? t('txList.scope.all')] : []),
    ...(filters.length > 0 ? filters : [t('txList.filter.all')]),
    ...(kind.sortable ? [t(SORT_LABEL[conditions.sort])] : []),
  ]
}

/**
 * 빈 상태 한 줄: "{기간} {결제수단} {상태 또는 목록 이름} 내역이 없어요"("최근 7일 취소 내역이 없어요").
 * 요약 줄과 같은 조건 값에서 만들므로 고른 탭·필터와 문구가 어긋나지 않는다(토스 소비 탭 문구 오류 참고).
 * 종류에 `emptySubject`가 없으면 예전 고정 문구(`empty`).
 */
export function emptyTitle(t: Translate, locale: Locale, kind: ListKind, conditions: ListConditions): string {
  if (!kind.emptySubject) return t(kind.empty)
  const { method, statuses } = pickedOptions(kind, conditions)
  const subject = [
    method ? t(method.emptyLabel ?? method.label) : null,
    joinLabels(statuses.map((status) => t(status.emptyLabel ?? status.label))) ?? t(kind.emptySubject),
  ]
    .filter((part) => part !== null)
    .join(' ')
  return t('txList.empty.title', { period: periodText(t, locale, conditions.period), subject })
}
