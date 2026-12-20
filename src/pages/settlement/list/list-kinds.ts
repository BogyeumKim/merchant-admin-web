import { CirclePause, HandCoins, Wallet } from 'lucide-react'

import type { ListKind } from '@/widgets/scoped-list'
import { PAYOUT_HOLD_STATUSES, PREPAYMENT_STATUSES, SETTLEMENT_STATUSES } from '@/entities/settlement'

/**
 * 정산 탭 목록 종류 설정(틀은 `widgets/scoped-list`, 거래 탭 목록과 같은 필터 시트·합계 카드).
 * - 결제수단 묶음은 없다: 입금·선지급은 결제수단별로 나뉘지 않는다(수단별 내역은 정산 상세에 따로 있다).
 * - 상태는 entity의 상태 값 그대로. 줄 오른쪽 아래에 늘 상태 글자를 둔다(평상 상태는 회색 글자, 보류·미입금만 배지:
 *   `ui/status-badges`). 그래서 `plainStatuses`(틀의 배지 빼기)는 비워 둔다.
 * - 금액 조건은 입금액·선지급 금액 기준.
 * - 빈 상태는 거래 목록과 같은 틀: "최근 3개월 지급 보류 내역이 없어요"(기간 이름 + `emptySubject`, 상태를 고르면 그 상태 이름).
 */
export const SETTLEMENT_LIST_KINDS = {
  history: {
    title: 'menu.settlementHistory',
    statusTitle: 'txList.section.status',
    statuses: SETTLEMENT_STATUSES.map((value) => ({ value, label: `settle.status.${value}` as const })),
    plainStatuses: [],
    methods: [],
    total: { type: 'amount', label: 'settle.history.total' },
    amountRange: true,
    empty: 'settle.history.empty',
    emptySubject: 'settle.history.emptySubject',
    emptyIcon: Wallet,
    // 상태는 화면 위 탭이 고른다: 시트·요약 줄에서는 뺀다.
    statusInTabs: true,
    notice: 'settle.bankNotice',
    inset: 'none',
    // 정산 달력과 합친 화면: 기본은 이번 달("◀ 12월 ▶" + 달력), 시트에서 직접 설정 기간으로 바꿀 수 있다.
    monthly: true,
    sortable: true,
  },
  prepayments: {
    title: 'menu.prepayments',
    statusTitle: 'txList.section.status',
    statuses: PREPAYMENT_STATUSES.map((value) => ({ value, label: `settle.pre.status.${value}` as const })),
    plainStatuses: [],
    methods: [],
    total: { type: 'amount', label: 'settle.pre.total' },
    amountRange: true,
    empty: 'settle.pre.empty',
    emptySubject: 'settle.pre.emptySubject',
    emptyIcon: HandCoins,
    // 신청은 앱 홈의 신청 카드가 맡는다(여기에는 신청 버튼을 두지 않는다).
    notice: 'settle.pre.applyHint',
    inset: 'none',
    // 선지급은 건이 드물어 7일로는 대개 비어 보인다(사용자 결정 2026-11-30: 기본 최근 3개월).
    defaultPeriod: 'threeMonths',
  },
  payoutHolds: {
    title: 'menu.payoutHolds',
    statusTitle: 'txList.section.status',
    statuses: PAYOUT_HOLD_STATUSES.map((value) => ({ value, label: `settle.payoutHold.status.${value}` as const })),
    plainStatuses: [],
    methods: [],
    total: { type: 'amount', label: 'settle.payoutHold.total' },
    amountRange: true,
    empty: 'settle.payoutHold.empty',
    emptySubject: 'settle.payoutHold.emptySubject',
    emptyIcon: CirclePause,
    // 묶음 기준 안내는 화면 맨 위 안내 한 줄(+ 자세히 시트)에 합쳤다.
    inset: 'none',
    // 보류는 드물어 7일로는 대개 비어 보인다(선지급 내역과 같은 이유로 3개월).
    defaultPeriod: 'threeMonths',
  },
} as const satisfies Record<string, ListKind>
