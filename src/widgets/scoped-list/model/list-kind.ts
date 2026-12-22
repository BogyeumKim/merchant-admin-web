import type { LucideIcon } from 'lucide-react'

import type { MessageKey } from '@/shared/i18n'
import type { PeriodPreset } from '@/shared/lib/date'

import type { SearchLength } from './list-params'

export type ListOption = {
  value: string
  label: MessageKey
  /** 빈 상태 문장에 넣을 이름(문장형 라벨 "잔액이 부족해요" → "잔액 부족"). 없으면 `label`. */
  emptyLabel?: MessageKey
}

/**
 * 목록 종류 하나의 차이. 목록 틀(`ListBody`)과 필터 시트는 종류 이름을 보지 않고 이 값만 쓴다.
 * 종류 설정 값(거래 탭 `LIST_KINDS`, 정산 탭 `SETTLEMENT_LIST_KINDS`)은 각 page가 갖는다.
 * - statuses: 필터 시트의 상태 선택지. 여러 개 고를 수 있고 아무것도 고르지 않으면 전체다("전체" 칸 없음).
 * - methods: 결제수단(결제 유형) 선택지. 하나만 고르고 "전체"는 틀이 앞에 붙인다. 비어 있으면 그 묶음을 그리지 않는다.
 * - plainStatuses: 배지를 붙이지 않는 평상 상태("상태 배지는 예외에만"). 현금영수증의 발행.
 *   실패·취소 요청·발송 내역은 상태 자체가 정보라 비워 두어 모든 행에 배지를 둔다.
 * - total: 합계 카드. `amount`면 큰 합계 금액 + 건수, `count`면 건수만(합계가 뜻이 없는 목록).
 *   `note`는 합계의 계산 기준 한 줄(취소를 빼고 더하는 목록만). 종류마다 정해진 글이라 응답과 상관없이 늘 같은 자리에 있다.
 *   `countLabel`·`canceledLabel`은 건수 줄 문구(복수형 키, `{count}`). 없으면 "N건 · 취소 N건 포함".
 */
export type ListKind = {
  title: MessageKey
  /** 서버 계약 전 더미 목록. 합계 카드에 "예시 자료"를 둔다. 서버에 연결하면 지운다. */
  sample?: boolean
  /** 상태 묶음 제목(실패 내역은 "실패 사유"). */
  statusTitle: MessageKey
  statuses: readonly ListOption[]
  plainStatuses: readonly string[]
  methods: readonly ListOption[]
  /** 결제수단 묶음 제목(거래내역은 "결제 유형"). 없으면 "결제수단". */
  methodTitle?: MessageKey
  total:
    | { type: 'amount'; label: MessageKey; note?: MessageKey; countLabel?: MessageKey; canceledLabel?: MessageKey }
    | { type: 'count' }
  /**
   * 금액 범위 조건(최소~최대)을 시트에 둘지. 목록 API가 `minAmount`·`maxAmount`를 받아야 한다.
   * 받지 않는 목록(서버 거래내역)은 빼 두어 주소에 금액이 있어도 읽지 않는다.
   */
  amountRange?: boolean
  empty: MessageKey
  emptyIcon: LucideIcon
  /** 합계 카드 아래 안내(있을 때만). */
  notice?: MessageKey
  /** 행에 아이콘 배지가 있으면 `icon`(구분선 시작 위치·추가 로딩 스켈레톤). */
  inset: 'icon' | 'none'
  /** 끝까지 불러왔을 때 문구. 없으면 공용 기본 문구. */
  endLabel?: MessageKey
  /**
   * 빈 상태 문장의 대상 이름(예: "거래" → "최근 7일 거래 내역이 없어요", 상태를 고르면 그 이름 "최근 7일 취소 내역이 없어요").
   * 문장을 화면의 요약 줄과 같은 값(기간·고른 상태)으로 만들어 탭·필터와 문구가 어긋나지 않게 한다. 없으면 `empty` 문구.
   */
  emptySubject?: MessageKey
  /** 검색(🔍)을 둘 때 검색칸 안내 문구(무엇으로 찾는지). 없으면 검색 버튼을 두지 않는다. 목록 API가 `query`를 받아야 한다. */
  searchPlaceholder?: MessageKey
  /** 검색어 길이 규칙(서버 계약). 짧으면 요청하지 않고 칸 아래에 알린다. 없으면 한 글자부터, 길이 제한 없음. */
  searchLength?: SearchLength
  /** 정렬(최신순·오래된순)을 고를 수 있으면 true. 목록 API가 `sort`를 받아야 한다. */
  sortable?: boolean
  /**
   * 달 단위로 넘겨 보는 목록(정산 내역: "◀ 12월 ▶" + 달력). 기본 기간이 이번 달이 되고, 시트의 기간은 [월별 | 직접 설정]이다
   * (SOL 조회기간 "월별 | 기간별"). 달은 화면이 넘기고 주소에는 넣지 않는다(`useRememberedMonth`).
   */
  monthly?: boolean
  /**
   * 상태를 화면 위 탭([전체 | 입금 예정 | 입금 완료 | 보류])으로 고르는 목록(정산 내역). 같은 조건을 두 곳에서 고르지 않게
   * 시트의 상태 묶음과 요약 줄의 상태 글자를 빼고, [초기화]·[조건 초기화]도 고른 탭은 그대로 둔다(탭 바꾸기는 탭이 맡는다).
   */
  statusInTabs?: boolean
  /** 기본 조회 기간. 없으면 최근 7일. [초기화]·주소에 기간이 없을 때 이 값으로 연다(선지급 내역은 3개월, 사용자 결정). */
  defaultPeriod?: PeriodPreset
}

/** 평상 상태면 배지를 빼고, 예외 상태면 넘긴 배지를 그대로 돌려준다. */
export const exceptionBadge = <T>(kind: ListKind, status: string, badge: T): T | undefined =>
  kind.plainStatuses.includes(status) ? undefined : badge
