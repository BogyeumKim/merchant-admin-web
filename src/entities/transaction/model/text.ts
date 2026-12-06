import type { Locale } from '@/shared/bridge'
import type { MessageKey, Translate } from '@/shared/i18n'
import { toDateKey } from '@/shared/lib/date'
import { formatNumber, formatTime } from '@/shared/lib/format'

import type { PaymentMethod } from './codes'

/** 0 → "일시불", 3 → "3개월" */
export const formatInstallment = (t: Translate, months: number, locale: Locale) =>
  months === 0 ? t('tx.installment.lumpSum') : t('tx.installment.months', { count: formatNumber(months, locale) })

/** 마스킹 카드번호의 끝 4자리만 목록에 보인다: "9999-12**-****-1234" → "1234" */
export const cardLast4 = (masked: string | null) => (masked ? masked.slice(-4) : null)

/** 목록 부제의 짧은 날짜(한국 날짜): ko "11.28", en "11/28". 연도는 목록 묶음 제목이 알려 준다. */
export function formatShortDate(input: string, locale: Locale): string {
  const [, month = '', day = ''] = toDateKey(input).split('-')
  return locale === 'ko' ? `${month}.${day}` : `${month}/${day}`
}

/**
 * 목록 부제 토큰: ["13:07", "신용카드", "*3297", "6개월"]. `MetaLine`(shared/ui)에 넘겨 토큰 단위로 줄바꿈되게 한다.
 * 중요한 순서(시각 → 결제수단 → 카드 끝자리 → 할부)로 둔다. 결제수단 글자(`methodText`)는 행 제목이 이미 그 이름이면 넘기지 않는다.
 * 일시불은 생략하고, 간편결제처럼 카드번호가 없으면 끝자리도 뺀다.
 */
export function paymentSummaryItems(
  t: Translate,
  locale: Locale,
  {
    time,
    methodText,
    maskedCardNumber,
    installmentMonths,
  }: { time: string; methodText?: string; maskedCardNumber: string | null; installmentMonths: number },
): string[] {
  const last4 = cardLast4(maskedCardNumber)
  return [
    formatTime(time, locale),
    methodText ?? null,
    last4 ? `*${last4}` : null,
    installmentMonths >= 2 ? formatInstallment(t, installmentMonths, locale) : null,
  ].filter((item) => item !== null)
}

/** 상세의 카드사 줄 이름. 간편결제의 값(샘플페이 등)은 카드사가 아니라 결제사라 이름을 바꾼다. */
export const issuerLabelKey = (method: PaymentMethod): MessageKey =>
  method === 'easyPay' ? 'tx.detail.easyPayProvider' : 'tx.detail.issuer'
