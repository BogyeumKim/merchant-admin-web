import { CircleX, FileText, ReceiptText, Send, Undo2 } from 'lucide-react'

import { CASH_RECEIPT_STATUSES } from '@/entities/cash-receipt'
import { LINK_STATUSES } from '@/entities/payment-request'
import type { ListKind, ListOption } from '@/widgets/scoped-list'
import {
  CANCEL_REQUEST_STATUS_BADGE,
  CANCEL_REQUEST_STATUSES,
  FAILURE_REASON_TEXT,
  FAILURE_REASONS,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
} from '@/entities/transaction'
import type { MessageKey } from '@/shared/i18n'

/**
 * 거래 탭 목록 종류 설정(틀은 `widgets/scoped-list`). 모든 목록이 검색(🔍)·정렬(최신순·오래된순)을 쓰고(더미 API가 받음),
 * 빈 상태 문장은 기간 + 고른 상태(`emptyLabel`) 또는 목록 이름(`emptySubject`)으로 만든다("최근 7일 취소 내역이 없어요").
 * 행은 아이콘 없이 텍스트 2줄 × 2열(SOL)이라 구분선은 왼쪽 끝부터(`inset: 'none'`).
 */
const methodOptions: readonly ListOption[] = PAYMENT_METHODS.map((value) => ({
  value,
  label: PAYMENT_METHOD_LABEL[value],
}))

const paylinkStatuses: readonly ListOption[] = LINK_STATUSES.map((value) => ({
  value,
  label: `paylink.status.${value}` as const,
  emptyLabel: `paylink.emptyLabel.${value}` as const,
}))

const paylinkKind = (title: MessageKey): ListKind => ({
  title,
  statusTitle: 'txList.section.status',
  statuses: paylinkStatuses,
  plainStatuses: [],
  // 채널은 메뉴가 정한다(문자·카카오톡 내역이 따로). 결제수단 묶음은 없다.
  methods: [],
  total: { type: 'count' },
  amountRange: true,
  empty: 'paylink.empty.title',
  emptySubject: 'paylink.emptySubject',
  emptyIcon: Send,
  inset: 'none',
  searchPlaceholder: 'paylink.searchPlaceholder',
  sortable: true,
})

export const LIST_KINDS = {
  history: {
    title: 'menu.transactionHistory',
    statusTitle: 'txList.section.status',
    statuses: [
      { value: 'approved', label: 'tx.status.approved' },
      { value: 'canceled', label: 'tx.filter.statusCanceled', emptyLabel: 'tx.status.canceled' },
    ],
    plainStatuses: ['approved'],
    methods: methodOptions,
    total: { type: 'amount', label: 'txList.total.amount', note: 'txList.total.canceledNote' },
    amountRange: true,
    empty: 'tx.history.empty',
    emptySubject: 'tx.history.emptySubject',
    emptyIcon: ReceiptText,
    inset: 'none',
    endLabel: 'tx.list.end',
    searchPlaceholder: 'tx.history.searchPlaceholder',
    sortable: true,
  },
  failed: {
    title: 'menu.failedTransactions',
    statusTitle: 'txList.section.reason',
    statuses: FAILURE_REASONS.map((value) => ({
      value,
      label: FAILURE_REASON_TEXT[value].title,
      emptyLabel: FAILURE_REASON_TEXT[value].short,
    })),
    plainStatuses: [],
    methods: methodOptions,
    // 돈이 오가지 않은 시도라 금액 합계는 뜻이 없다.
    total: { type: 'count' },
    amountRange: true,
    empty: 'tx.failed.empty',
    emptySubject: 'tx.failed.emptySubject',
    emptyIcon: CircleX,
    notice: 'tx.failed.notice',
    inset: 'none',
    endLabel: 'tx.list.end',
    searchPlaceholder: 'tx.failed.searchPlaceholder',
    sortable: true,
  },
  cancelRequests: {
    title: 'menu.cancelRequests',
    statusTitle: 'txList.section.status',
    statuses: CANCEL_REQUEST_STATUSES.map((value) => ({
      value,
      label: CANCEL_REQUEST_STATUS_BADGE[value].label,
      emptyLabel: `tx.cancel.emptyLabel.${value}` as const,
    })),
    plainStatuses: [],
    methods: methodOptions,
    // 처리 중·거절이 섞여 있어 요청 금액 합계는 실제로 빠진 돈이 아니다.
    total: { type: 'count' },
    amountRange: true,
    empty: 'tx.cancel.empty',
    emptySubject: 'tx.cancel.emptySubject',
    emptyIcon: Undo2,
    inset: 'none',
    endLabel: 'tx.list.end',
    searchPlaceholder: 'tx.cancel.searchPlaceholder',
    sortable: true,
  },
  smsHistory: paylinkKind('menu.smsHistory'),
  kakaoHistory: paylinkKind('menu.kakaoHistory'),
  cashReceipts: {
    title: 'menu.cashReceiptHistory',
    statusTitle: 'txList.section.status',
    statuses: CASH_RECEIPT_STATUSES.map((value) => ({
      value,
      label: `cashReceipt.status.${value}` as const,
      emptyLabel: `cashReceipt.emptyLabel.${value}` as const,
    })),
    plainStatuses: ['issued'],
    // 현금영수증에는 카드 결제수단이 없다.
    methods: [],
    total: { type: 'amount', label: 'txList.total.issued', note: 'txList.total.canceledNote' },
    amountRange: true,
    empty: 'cashReceipt.empty',
    emptySubject: 'cashReceipt.emptySubject',
    emptyIcon: FileText,
    notice: 'cashReceipt.pcOnly',
    inset: 'none',
    searchPlaceholder: 'cashReceipt.searchPlaceholder',
    sortable: true,
  },
} as const satisfies Record<string, ListKind>
