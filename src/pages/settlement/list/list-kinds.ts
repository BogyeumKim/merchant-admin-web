import { calendarIcon } from '@/shared/ui/color-icons'
import type { ListKind } from '@/widgets/scoped-list'
import { SETTLEMENT_STATUSES } from '@/entities/settlement'

/**
 * 정산 탭 목록 종류 설정(틀은 `widgets/scoped-list`, 거래 탭 목록과 같은 필터 시트·합계 카드).
 * - 결제수단 묶음은 없다: 입금은 결제수단별로 나뉘지 않는다(수단별 내역은 정산 상세에 따로 있다).
 * - 상태는 entity의 상태 값 그대로. 줄 오른쪽 아래에 늘 상태 글자를 둔다(평상 상태라 회색 글자:
 *   `ui/status-badges`). 그래서 `plainStatuses`(틀의 배지 빼기)는 비워 둔다.
 * - 금액 조건은 입금액 기준(정산 내역만).
 * - 빈 상태는 거래 목록과 같은 틀: "12월 입금 내역이 없어요"(기간 이름 + `emptySubject`, 상태를 고르면 그 상태 이름).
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
    emptyIcon: calendarIcon,
    // 상태는 화면 위 탭이 고른다: 시트·요약 줄에서는 뺀다.
    statusInTabs: true,
    notice: 'settle.bankNotice',
    inset: 'icon',
    // 정산 달력과 합친 화면: 기본은 이번 달("◀ 12월 ▶" + 달력), 시트에서 직접 설정 기간으로 바꿀 수 있다.
    monthly: true,
    sortable: true,
  },
} as const satisfies Record<string, ListKind>
