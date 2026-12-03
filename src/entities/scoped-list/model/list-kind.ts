import type { LucideIcon } from 'lucide-react'

import type { MessageKey } from '@/shared/i18n'
import type { PeriodPreset } from '@/shared/lib/date'

export type ListOption = { value: string; label: MessageKey }

/**
 * 목록 종류 하나의 차이. 목록 틀(`ListBody`)과 필터 시트는 종류 이름을 보지 않고 이 값만 쓴다.
 * 종류 설정 값(거래 탭 `LIST_KINDS`, 정산 탭 `SETTLEMENT_LIST_KINDS`)은 각 feature가 갖는다.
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
  /** 기본 조회 기간. 없으면 최근 7일. [초기화]·주소에 기간이 없을 때 이 값으로 연다(선지급 내역은 3개월, 사용자 결정). */
  defaultPeriod?: PeriodPreset
}

/** 평상 상태면 배지를 빼고, 예외 상태면 넘긴 배지를 그대로 돌려준다. */
export const exceptionBadge = <T>(kind: ListKind, status: string, badge: T): T | undefined =>
  kind.plainStatuses.includes(status) ? undefined : badge
