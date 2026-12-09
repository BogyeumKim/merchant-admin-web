import type { CashPaymentMethod, CashReceiptPurpose, CashReceiptStatus } from '@/entities/cash-receipt'
import type { MessageKey } from '@/shared/i18n'
import type { BadgeTone } from '@/shared/ui/badge'

export const PURPOSE_LABEL: Record<CashReceiptPurpose, MessageKey> = {
  incomeDeduction: 'cashReceipt.purpose.incomeDeduction',
  expenseProof: 'cashReceipt.purpose.expenseProof',
}

/** 발행은 평상 상태(회색 글자), 취소만 배지(`StatusMark` 규칙 "평상 = 회색 글자, 주의 = 배지"). */
export const STATUS_BADGE: Record<CashReceiptStatus, { label: MessageKey; tone: BadgeTone | null }> = {
  issued: { label: 'cashReceipt.status.issued', tone: null },
  canceled: { label: 'cashReceipt.status.canceled', tone: 'neutral' },
}

export const PAYMENT_METHOD_LABEL: Record<CashPaymentMethod, MessageKey> = {
  bankTransfer: 'cashReceipt.paymentMethod.bankTransfer',
  virtualAccount: 'cashReceipt.paymentMethod.virtualAccount',
  cash: 'cashReceipt.paymentMethod.cash',
}
