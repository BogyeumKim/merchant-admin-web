import type { Locale } from '@/shared/bridge'
import type { MessageKey, Translate } from '@/shared/i18n'
import { toDateKey } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'

import { PAY_TYPE_LABEL, type CardIssuer, type PaymentMethod, type PayType } from './codes'

/** 0 → "일시불", 3 → "3개월" */
export const formatInstallment = (t: Translate, months: number, locale: Locale) =>
  months === 0 ? t('tx.installment.lumpSum') : t('tx.installment.months', { count: formatNumber(months, locale) })

/** 응답의 카드 값(모르면 없다). */
type CardInfo = { cardIssuer?: CardIssuer; cardIssuerName?: string; maskedCardNo?: string }

/** 카드사 이름 "신한카드". 서버 이름은 "신한"처럼 짧아 아는 카드사는 키로 이름을 붙이고, 그 밖은 서버 이름 그대로. */
export const cardIssuerText = (t: Translate, { cardIssuer, cardIssuerName }: CardInfo) =>
  cardIssuer && cardIssuer !== 'other' ? t(`tx.issuer.${cardIssuer}`) : cardIssuerName

/** 카드 표기 "신한카드 *1234". 카드사를 모르면 끝자리만, 둘 다 없으면 `undefined`. */
export const cardTitle = (t: Translate, card: CardInfo) =>
  [cardIssuerText(t, card), card.maskedCardNo && `*${card.maskedCardNo}`].filter(Boolean).join(' ') || undefined

/** 목록 보조 줄의 상품명. 상품명이 없으면(단말기 결제) 단말기 번호. */
export const productText = (t: Translate, { productName, terminalNo }: { productName?: string; terminalNo?: string }) =>
  productName ?? (terminalNo && t('tx.row.terminal', { no: terminalNo }))

type RowInfo = CardInfo & {
  productName?: string
  terminalNo?: string
  easyPayProviderName?: string
  payType?: PayType
}

/**
 * 거래 줄의 제목과 보조 줄 값(거래내역·정산에 든 거래 공용).
 * 제목은 상품명 → 카드 → 페이 이름 → 결제 유형 중 처음 있는 값이다(모두 없으면 `undefined`, 대체 문구는 화면이 정한다).
 * 제목에 쓴 값은 보조 줄에서 뺀다. 단말기 번호는 제목이 되지 않고, 상품명이 없을 때 보조 줄에만 둔다(단말기가 여럿인 가맹점의 단서).
 */
export function transactionRowText(t: Translate, tx: RowInfo) {
  const card = cardTitle(t, tx)
  const typeLabel = tx.payType && t(PAY_TYPE_LABEL[tx.payType])
  const easyPay = tx.easyPayProviderName ?? (tx.payType === 'easyPay' ? typeLabel : undefined)
  const title = tx.productName ?? card ?? easyPay ?? typeLabel
  const rest = (value: string | undefined) => (value === title ? undefined : value)
  return {
    title,
    easyPay: rest(easyPay),
    card: rest(card),
    terminal: tx.productName === undefined ? productText(t, tx) : undefined,
  }
}

/** 목록 부제의 짧은 날짜(한국 날짜): ko "11.28", en "11/28". 연도는 목록 묶음 제목이 알려 준다. */
export function formatShortDate(input: string, locale: Locale): string {
  const [, month = '', day = ''] = toDateKey(input).split('-')
  return locale === 'ko' ? `${month}.${day}` : `${month}/${day}`
}

/** 상세의 카드사 줄 이름. 간편결제의 값(샘플페이 등)은 카드사가 아니라 결제사라 이름을 바꾼다. */
export const issuerLabelKey = (method: PaymentMethod): MessageKey =>
  method === 'easyPay' ? 'tx.detail.easyPayProvider' : 'tx.detail.issuer'
