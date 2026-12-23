import { CalendarDays, CreditCard, Globe, Keyboard, Smartphone, WalletCards, type LucideIcon } from 'lucide-react'

import type { MessageKey } from '@/shared/i18n'
import type { BadgeTone } from '@/shared/ui/badge'
import type { IconBadgeTone } from '@/shared/ui/icon-badge'

/**
 * 거래 도메인의 코드 값과 화면 표기. 거래내역(상태·결제 유형·이력 종류)은 서버 enum 값 그대로다.
 * 표기(번역 키)와 배지 색은 여기 한 곳에서 정해 세 목록과 상세가 같은 말을 쓰게 한다.
 */

/** 실패·취소 요청·영수증(서버 계약 전 더미)의 결제수단. 서버 거래내역은 결제 유형(`PAY_TYPES`)을 쓴다. */
export const PAYMENT_METHODS = ['creditCard', 'checkCard', 'easyPay', 'keyIn'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, MessageKey> = {
  creditCard: 'tx.method.creditCard',
  checkCard: 'tx.method.checkCard',
  easyPay: 'tx.method.easyPay',
  keyIn: 'tx.method.keyIn',
}

type MethodLook = { icon: LucideIcon; tone: IconBadgeTone }

/** 실패·취소 요청 행의 결제수단 아이콘과 색. 같은 뜻이면 결제 유형(`PAY_TYPE_LOOK`)과 같은 색이다. */
export const PAYMENT_METHOD_LOOK: Record<PaymentMethod, MethodLook> = {
  creditCard: { icon: CreditCard, tone: 'indigo' },
  checkCard: { icon: WalletCards, tone: 'teal' },
  easyPay: { icon: Smartphone, tone: 'green' },
  keyIn: { icon: Keyboard, tone: 'amber' },
}

/** 서버 거래내역의 결제 유형(`payType`, 목록 필터 값과 같다). 단말기·키인·온라인·정기결제·간편결제. */
export const PAY_TYPES = ['terminal', 'keyIn', 'online', 'billing', 'easyPay'] as const
export type PayType = (typeof PAY_TYPES)[number]

export const PAY_TYPE_LABEL: Record<PayType, MessageKey> = {
  terminal: 'tx.payType.terminal',
  keyIn: 'tx.payType.keyIn',
  online: 'tx.payType.online',
  billing: 'tx.payType.billing',
  easyPay: 'tx.payType.easyPay',
}

/**
 * 거래 행 왼쪽 아이콘과 색. 채운 글리프로 그려지므로 닫힌 모양 위에 뜻이 파이는 것을 골랐다
 * (정기결제는 화살표 아이콘이 채우면 사라져 달력). 색은 훑어보기를 돕는 장식이고 뜻은 행의 결제 유형 글자가 전한다.
 */
export const PAY_TYPE_LOOK: Record<PayType, MethodLook> = {
  terminal: { icon: CreditCard, tone: 'indigo' },
  keyIn: { icon: Keyboard, tone: 'amber' },
  online: { icon: Globe, tone: 'teal' },
  billing: { icon: CalendarDays, tone: 'violet' },
  easyPay: { icon: Smartphone, tone: 'green' },
}

/**
 * 거래의 지금 상태(서버 `status`). 결제 한 건이 한 줄이고 취소되면 그 줄의 상태가 바뀐다.
 * 목록 상태 필터 값과 같다(여러 개 고르면 쉼표로 이어 보낸다).
 */
export const TRANSACTION_STATUSES = ['completed', 'canceled', 'partiallyCanceled'] as const
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number]

/**
 * 상태 표기(`StatusMark`). `tone: null`은 평상 상태라 배지 없이 회색 글자다("평상 = 회색 글자, 주의 = 배지").
 * 취소는 돈이 빠진 일이라 배지로 눈에 띄게 둔다.
 */
export const TRANSACTION_STATUS_BADGE: Record<TransactionStatus, { label: MessageKey; tone: BadgeTone | null }> = {
  completed: { label: 'tx.status.completed', tone: null },
  canceled: { label: 'tx.status.canceled', tone: 'neutral' },
  partiallyCanceled: { label: 'tx.status.partiallyCanceled', tone: 'neutral' },
}

/** 거래 상세의 결제·취소 이력 한 줄 종류(서버 `events[].type`). */
export const TRANSACTION_EVENT_TYPES = ['approval', 'cancel', 'partialCancel'] as const
export type TransactionEventType = (typeof TRANSACTION_EVENT_TYPES)[number]

export const TRANSACTION_EVENT_LABEL: Record<TransactionEventType, MessageKey> = {
  approval: 'tx.event.approval',
  cancel: 'tx.event.cancel',
  partialCancel: 'tx.event.partialCancel',
}

/**
 * 거래내역 검색어 길이(서버 계약): 앞뒤 공백을 뺀 2~50자. 1자는 서버가 400으로 거절하므로 보내지 않는다.
 * 4자 이상은 주문·단말기 거래·승인 번호 앞부분 또는 상품명 낱말 앞부분, 2~3자는 상품명만 찾는다.
 */
export const TRANSACTION_SEARCH_LENGTH = { min: 2, max: 50 } as const

/**
 * 승인 실패 사유 묶음. 카드사·VAN 응답 코드는 수백 개라 서버가 이 묶음으로 나눠 주고 원래 코드(`responseCode`)를 함께 준다
 * (임시 결정, docs/pending-decisions.md "거래 실패 사유 분류").
 */
export const FAILURE_REASONS = [
  'insufficientBalance',
  'limitExceeded',
  'expiredCard',
  'wrongCardInfo',
  'suspendedCard',
  'installmentNotAllowed',
  'issuerUnavailable',
  'declined',
] as const
export type FailureReason = (typeof FAILURE_REASONS)[number]

/** title: 행·상세 제목(쉬운 문장), short: 빈 상태 문장에 넣는 짧은 이름("잔액 부족"), hint: 다음에 할 일. */
export const FAILURE_REASON_TEXT: Record<FailureReason, { title: MessageKey; short: MessageKey; hint: MessageKey }> = {
  insufficientBalance: {
    title: 'tx.failure.insufficientBalance',
    short: 'tx.failureShort.insufficientBalance',
    hint: 'tx.failureHint.otherCard',
  },
  limitExceeded: {
    title: 'tx.failure.limitExceeded',
    short: 'tx.failureShort.limitExceeded',
    hint: 'tx.failureHint.otherCard',
  },
  expiredCard: {
    title: 'tx.failure.expiredCard',
    short: 'tx.failureShort.expiredCard',
    hint: 'tx.failureHint.otherCard',
  },
  wrongCardInfo: {
    title: 'tx.failure.wrongCardInfo',
    short: 'tx.failureShort.wrongCardInfo',
    hint: 'tx.failureHint.checkInfo',
  },
  suspendedCard: {
    title: 'tx.failure.suspendedCard',
    short: 'tx.failureShort.suspendedCard',
    hint: 'tx.failureHint.otherCard',
  },
  installmentNotAllowed: {
    title: 'tx.failure.installmentNotAllowed',
    short: 'tx.failureShort.installmentNotAllowed',
    hint: 'tx.failureHint.lumpSum',
  },
  issuerUnavailable: {
    title: 'tx.failure.issuerUnavailable',
    short: 'tx.failureShort.issuerUnavailable',
    hint: 'tx.failureHint.retryLater',
  },
  declined: { title: 'tx.failure.declined', short: 'tx.failureShort.declined', hint: 'tx.failureHint.otherCard' },
}

export const CANCEL_REQUEST_STATUSES = ['requested', 'processing', 'completed', 'rejected'] as const
export type CancelRequestStatus = (typeof CANCEL_REQUEST_STATUSES)[number]

/** 요청됨·처리 중·완료는 할 일이 없는 평상 상태(회색 글자), 거절만 배지(다른 방법으로 취소해야 한다). */
export const CANCEL_REQUEST_STATUS_BADGE: Record<CancelRequestStatus, { label: MessageKey; tone: BadgeTone | null }> = {
  requested: { label: 'tx.cancelStatus.requested', tone: null },
  processing: { label: 'tx.cancelStatus.processing', tone: null },
  completed: { label: 'tx.cancelStatus.completed', tone: null },
  rejected: { label: 'tx.cancelStatus.rejected', tone: 'warning' },
}

export const CANCEL_REJECT_REASONS = [
  'periodExpired',
  'insufficientSettlementBalance',
  'issuerRejected',
  'alreadyCanceled',
] as const
export type CancelRejectReason = (typeof CANCEL_REJECT_REASONS)[number]

export const CANCEL_REJECT_REASON_LABEL: Record<CancelRejectReason, MessageKey> = {
  periodExpired: 'tx.rejectReason.periodExpired',
  insufficientSettlementBalance: 'tx.rejectReason.insufficientSettlementBalance',
  issuerRejected: 'tx.rejectReason.issuerRejected',
  alreadyCanceled: 'tx.rejectReason.alreadyCanceled',
}
