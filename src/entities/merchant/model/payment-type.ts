import type { MessageKey } from '@/shared/i18n'

import { isPaymentTypeCode, type PaymentType, type PaymentTypeCode } from './feature-status'

/** 결제 유형 이름표(화면 표시용). */
export const PAYMENT_TYPE_LABEL_KEY = {
  1: 'paymentType.terminal',
  2: 'paymentType.kiosk',
  3: 'paymentType.keyin',
  4: 'paymentType.online',
  6: 'paymentType.easyPay',
} as const satisfies Record<PaymentTypeCode, MessageKey>

/** 이름표가 있는 유형만 남긴다(서버에 새 유형이 와도 화면이 깨지지 않게 모르는 값은 뺀다). */
export const knownPaymentTypes = (types: readonly PaymentType[]): PaymentTypeCode[] => types.filter(isPaymentTypeCode)
