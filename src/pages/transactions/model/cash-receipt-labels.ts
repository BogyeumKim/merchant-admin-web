import { BriefcaseBusiness, Receipt, type LucideIcon } from 'lucide-react'

import type { CashPaymentMethod, CashReceiptPurpose, CashReceiptStatus } from '@/entities/cash-receipt'
import type { MessageKey } from '@/shared/i18n'
import type { BadgeTone } from '@/shared/ui/badge'
import type { IconBadgeTone } from '@/shared/ui/icon-badge'

export const PURPOSE_LABEL: Record<CashReceiptPurpose, MessageKey> = {
  incomeDeduction: 'cashReceipt.purpose.incomeDeduction',
  expenseProof: 'cashReceipt.purpose.expenseProof',
}

/** 줄 왼쪽 아이콘과 색(용도별). 뜻은 제목 글자가 전한다. */
export const PURPOSE_LOOK: Record<CashReceiptPurpose, { icon: LucideIcon; tone: IconBadgeTone }> = {
  incomeDeduction: { icon: Receipt, tone: 'green' },
  expenseProof: { icon: BriefcaseBusiness, tone: 'indigo' },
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
