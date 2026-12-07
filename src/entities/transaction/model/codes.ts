import { CreditCard, Keyboard, Smartphone, type LucideIcon } from 'lucide-react'

import type { MessageKey } from '@/shared/i18n'
import type { BadgeTone } from '@/shared/ui/badge'

/**
 * 거래 도메인의 코드 값과 화면 표기. 서버 계약이 정해지면 값 이름을 서버 enum에 맞춘다.
 * 표기(번역 키)와 배지 색은 여기 한 곳에서 정해 세 목록과 상세가 같은 말을 쓰게 한다.
 */

export const PAYMENT_METHODS = ['creditCard', 'checkCard', 'easyPay', 'keyIn'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, MessageKey> = {
  creditCard: 'tx.method.creditCard',
  checkCard: 'tx.method.checkCard',
  easyPay: 'tx.method.easyPay',
  keyIn: 'tx.method.keyIn',
}

/** 목록 행 왼쪽 아이콘. 결제수단 글자 대신 아이콘으로 보이고, 스크린리더는 `PAYMENT_METHOD_LABEL`을 읽는다. */
export const PAYMENT_METHOD_ICON: Record<PaymentMethod, LucideIcon> = {
  creditCard: CreditCard,
  checkCard: CreditCard,
  easyPay: Smartphone,
  keyIn: Keyboard,
}

/** 거래의 마지막 상태(승인 뒤 취소되면 한 행이 취소로 바뀐다: "마지막 상태로 합쳐 보기"). */
export const TRANSACTION_STATUSES = ['approved', 'canceled', 'partiallyCanceled'] as const
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number]

/**
 * 상태 표기(`StatusMark`). `tone: null`은 평상 상태라 배지 없이 회색 글자다("평상 = 회색 글자, 주의 = 배지").
 * 취소는 돈이 빠진 일이라 배지로 눈에 띄게 둔다.
 */
export const TRANSACTION_STATUS_BADGE: Record<TransactionStatus, { label: MessageKey; tone: BadgeTone | null }> = {
  approved: { label: 'tx.status.approved', tone: null },
  canceled: { label: 'tx.status.canceled', tone: 'neutral' },
  partiallyCanceled: { label: 'tx.status.partiallyCanceled', tone: 'neutral' },
}

/** 거래내역 상태 필터 값. `canceled`는 부분취소도 포함한다. */
export const TRANSACTION_STATUS_FILTERS = ['approved', 'canceled'] as const
export type TransactionStatusFilter = (typeof TRANSACTION_STATUS_FILTERS)[number]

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
