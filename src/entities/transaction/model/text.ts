import type { Locale } from '@/shared/bridge'
import type { MessageKey } from '@/shared/i18n'
import { toDateKey } from '@/shared/lib/date'
import { formatNumber, formatTime } from '@/shared/lib/format'

type Translate = (key: MessageKey) => string

/**
 * 사전에 보간이 없어(`shared/i18n`) 숫자가 들어가는 문구는 `{count}` 자리표시를 여기서 채운다.
 * i18n이 보간을 지원하게 되면 이 함수만 지운다.
 */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)
}

/** "12건" / "12 txns" */
export const formatCount = (t: Translate, count: number, locale: Locale) =>
  fillTemplate(t('tx.count'), { count: formatNumber(count, locale) })

/** 0 → "일시불", 3 → "3개월" */
export const formatInstallment = (t: Translate, months: number, locale: Locale) =>
  months === 0
    ? t('tx.installment.lumpSum')
    : fillTemplate(t('tx.installment.months'), { count: formatNumber(months, locale) })

/** 마스킹 카드번호의 끝 4자리만 목록에 보인다: "9999-12**-****-1234" → "1234" */
export const cardLast4 = (masked: string | null) => (masked ? masked.slice(-4) : null)

/** 목록 부제의 짧은 날짜(한국 날짜): ko "11.28", en "11/28". 연도는 목록 묶음 제목이 알려 준다. */
export function formatShortDate(input: string, locale: Locale): string {
  const [, month = '', day = ''] = toDateKey(input).split('-')
  return locale === 'ko' ? `${month}.${day}` : `${month}/${day}`
}

/**
 * 목록 부제 한 줄: "13:07 · *3297 · 6개월". 결제수단은 아이콘이 보여 주므로 쓰지 않고, 일시불은 생략한다.
 * 간편결제처럼 카드번호가 없으면 끝자리도 뺀다.
 */
export function paymentSummary(
  t: Translate,
  locale: Locale,
  {
    time,
    maskedCardNumber,
    installmentMonths,
  }: { time: string; maskedCardNumber: string | null; installmentMonths: number },
): string {
  const last4 = cardLast4(maskedCardNumber)
  return [
    formatTime(time, locale),
    last4 && `*${last4}`,
    installmentMonths >= 2 && formatInstallment(t, installmentMonths, locale),
  ]
    .filter(Boolean)
    .join(' · ')
}
