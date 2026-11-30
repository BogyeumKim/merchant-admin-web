import { CircleX, FileText, ReceiptText, Send, Undo2 } from 'lucide-react'

import { CASH_RECEIPT_STATUSES } from '@/entities/cash-receipt'
import { LINK_STATUSES } from '@/entities/payment-request'
import type { ListKind, ListOption } from '@/entities/scoped-list'
import {
  CANCEL_REQUEST_STATUS_BADGE,
  CANCEL_REQUEST_STATUSES,
  FAILURE_REASON_TEXT,
  FAILURE_REASONS,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
} from '@/entities/transaction'
import type { MessageKey } from '@/shared/i18n'

/** 거래 탭 목록 종류 설정(틀은 `entities/scoped-list`). */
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
