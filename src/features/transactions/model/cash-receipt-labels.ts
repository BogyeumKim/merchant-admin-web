import type { CashPaymentMethod, CashReceiptPurpose, CashReceiptStatus } from '@/entities/cash-receipt'
import type { MessageKey } from '@/shared/i18n'
import type { BadgeTone } from '@/shared/ui/badge'

export const PURPOSE_LABEL: Record<CashReceiptPurpose, MessageKey> = {
  incomeDeduction: 'cashReceipt.purpose.incomeDeduction',
  expenseProof: 'cashReceipt.purpose.expenseProof',
}

/** 발행 success, 취소 neutral(docs/pending-decisions.md 7번 배지 대응). */
export const STATUS_BADGE: Record<CashReceiptStatus, { label: MessageKey; tone: BadgeTone }> = {
  issued: { label: 'cashReceipt.status.issued', tone: 'success' },
  canceled: { label: 'cashReceipt.status.canceled', tone: 'neutral' },
}

export const PAYMENT_METHOD_LABEL: Record<CashPaymentMethod, MessageKey> = {
  bankTransfer: 'cashReceipt.paymentMethod.bankTransfer',
  virtualAccount: 'cashReceipt.paymentMethod.virtualAccount',
  cash: 'cashReceipt.paymentMethod.cash',
}
