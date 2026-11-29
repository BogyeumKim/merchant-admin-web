import { CircleX, FileText, ReceiptText, Send, Undo2, type LucideIcon } from 'lucide-react'

import { CASH_RECEIPT_STATUSES } from '@/entities/cash-receipt'
import { LINK_STATUSES } from '@/entities/payment-request'
import {
  CANCEL_REQUEST_STATUS_BADGE,
  CANCEL_REQUEST_STATUSES,
  FAILURE_REASON_TEXT,
  FAILURE_REASONS,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
} from '@/entities/transaction'
import type { MessageKey } from '@/shared/i18n'

export type ListOption = { value: string; label: MessageKey }

/**
 * 목록 종류 하나의 차이. 목록 틀(`ListBody`)과 필터 시트는 종류 이름을 보지 않고 이 값만 쓴다.
 * - statuses·methods: 필터 시트의 상태·결제수단 선택지("전체"는 틀이 앞에 붙인다). 비어 있으면 그 묶음을 그리지 않는다.
 * - plainStatuses: 배지를 붙이지 않는 평상 상태("상태 배지는 예외에만"). 거래내역의 승인, 현금영수증의 발행.
 *   실패·취소 요청·발송 내역은 상태 자체가 정보라 비워 두어 모든 행에 배지를 둔다.
 * - total: 합계 카드. `amount`면 큰 합계 금액 + 건수 + 취소 안내, `count`면 건수만(합계가 뜻이 없는 목록).
 */
export type ListKind = {
  title: MessageKey
  /** 상태 묶음 제목(실패 내역은 "실패 사유"). */
  statusTitle: MessageKey
  statuses: readonly ListOption[]
  plainStatuses: readonly string[]
  methods: readonly ListOption[]
  total: { type: 'amount'; label: MessageKey } | { type: 'count' }
  empty: MessageKey
  emptyIcon: LucideIcon
  /** 합계 카드 아래 안내(있을 때만). */
  notice?: MessageKey
  /** 행에 아이콘 배지가 있으면 `icon`(구분선 시작 위치·추가 로딩 스켈레톤). */
  inset: 'icon' | 'none'
  /** 끝까지 불러왔을 때 문구. 없으면 공용 기본 문구. */
  endLabel?: MessageKey
}

const methodOptions: readonly ListOption[] = PAYMENT_METHODS.map((value) => ({
  value,
  label: PAYMENT_METHOD_LABEL[value],
}))

const paylinkStatuses: readonly ListOption[] = LINK_STATUSES.map((value) => ({
  value,
  label: `paylink.status.${value}` as const,
}))

const paylinkKind = (title: MessageKey): ListKind => ({
  title,
  statusTitle: 'txList.section.status',
  statuses: paylinkStatuses,
  plainStatuses: [],
  // 채널은 메뉴가 정한다(문자·카카오톡 내역이 따로). 결제수단 묶음은 없다.
  methods: [],
  total: { type: 'count' },
  empty: 'paylink.empty.title',
  emptyIcon: Send,
  inset: 'none',
})

export const LIST_KINDS = {
  history: {
    title: 'menu.transactionHistory',
    statusTitle: 'txList.section.status',
    statuses: [
      { value: 'approved', label: 'tx.status.approved' },
      { value: 'canceled', label: 'tx.filter.statusCanceled' },
    ],
    plainStatuses: ['approved'],
    methods: methodOptions,
    total: { type: 'amount', label: 'txList.total.amount' },
    empty: 'tx.history.empty',
    emptyIcon: ReceiptText,
    inset: 'icon',
    endLabel: 'tx.list.end',
  },
  failed: {
    title: 'menu.failedTransactions',
    statusTitle: 'txList.section.reason',
    statuses: FAILURE_REASONS.map((value) => ({ value, label: FAILURE_REASON_TEXT[value].title })),
    plainStatuses: [],
    methods: methodOptions,
    // 돈이 오가지 않은 시도라 금액 합계는 뜻이 없다.
    total: { type: 'count' },
    empty: 'tx.failed.empty',
    emptyIcon: CircleX,
    notice: 'tx.failed.notice',
    inset: 'icon',
    endLabel: 'tx.list.end',
  },
  cancelRequests: {
    title: 'menu.cancelRequests',
    statusTitle: 'txList.section.status',
    statuses: CANCEL_REQUEST_STATUSES.map((value) => ({ value, label: CANCEL_REQUEST_STATUS_BADGE[value].label })),
    plainStatuses: [],
    methods: methodOptions,
    // 처리 중·거절이 섞여 있어 요청 금액 합계는 실제로 빠진 돈이 아니다.
    total: { type: 'count' },
    empty: 'tx.cancel.empty',
    emptyIcon: Undo2,
    inset: 'icon',
    endLabel: 'tx.list.end',
  },
  smsHistory: paylinkKind('menu.smsHistory'),
  kakaoHistory: paylinkKind('menu.kakaoHistory'),
  cashReceipts: {
    title: 'menu.cashReceiptHistory',
    statusTitle: 'txList.section.status',
    statuses: CASH_RECEIPT_STATUSES.map((value) => ({ value, label: `cashReceipt.status.${value}` as const })),
    plainStatuses: ['issued'],
    // 현금영수증에는 카드 결제수단이 없다.
    methods: [],
    total: { type: 'amount', label: 'txList.total.issued' },
    empty: 'cashReceipt.empty',
    emptyIcon: FileText,
    notice: 'cashReceipt.pcOnly',
    inset: 'none',
  },
} as const satisfies Record<string, ListKind>

/** 평상 상태면 배지를 빼고, 예외 상태면 넘긴 배지를 그대로 돌려준다. */
export const exceptionBadge = <T>(kind: ListKind, status: string, badge: T): T | undefined =>
  kind.plainStatuses.includes(status) ? undefined : badge
