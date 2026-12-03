import type { PayoutHoldStatus, PrepaymentStatus, SettlementStatus } from '@/entities/settlement'
import { useT, type MessageKey } from '@/shared/i18n'
import { todayKey } from '@/shared/lib/date'
import { Badge, type BadgeTone } from '@/shared/ui/badge'

/**
 * 상태 배지 tone은 docs/pending-decisions.md 7번(대기·처리 중 warning, 완료 success)을 따른다.
 * 보류는 돈이 멈춘 위험 상태라 danger로 올린다.
 */
const SETTLEMENT: Record<SettlementStatus, { key: MessageKey; tone: BadgeTone }> = {
  scheduled: { key: 'settle.status.scheduled', tone: 'warning' },
  paid: { key: 'settle.status.paid', tone: 'success' },
  held: { key: 'settle.status.held', tone: 'danger' },
}

/**
 * 입금예정 중 입금일이 오늘인 건은 "오늘 입금 예정"으로 쓴다(토스 등 국내 금융 앱 관행).
 * 돈이 실제로 들어오기 전이라 "입금완료"로 앞당기지 않고, 화면이 아니라 입금일(데이터)로 가른다.
 */
function settlementStatusKey(status: SettlementStatus, depositDate: string): MessageKey {
  return status === 'scheduled' && depositDate === todayKey() ? 'settle.status.dueToday' : SETTLEMENT[status].key
}

export function SettlementStatusBadge({ status, depositDate }: { status: SettlementStatus; depositDate: string }) {
  const t = useT()
  return <Badge tone={SETTLEMENT[status].tone}>{t(settlementStatusKey(status, depositDate))}</Badge>
}

/** 상환완료는 끝난 건이라 중립으로 둔다(진행 중인 건이 눈에 띄게). */
const PREPAYMENT: Record<PrepaymentStatus, { key: MessageKey; tone: BadgeTone }> = {
  requested: { key: 'settle.pre.status.requested', tone: 'warning' },
  paid: { key: 'settle.pre.status.paid', tone: 'success' },
  repaying: { key: 'settle.pre.status.repaying', tone: 'warning' },
  repaid: { key: 'settle.pre.status.repaid', tone: 'neutral' },
}

/** 지급보류는 돈이 멈춘 상태라 danger, 미입금은 계좌만 고치면 풀리는 대기라 warning, 해제는 끝난 건이라 success. */
const PAYOUT_HOLD: Record<PayoutHoldStatus, { key: MessageKey; tone: BadgeTone }> = {
  held: { key: 'settle.payoutHold.status.held', tone: 'danger' },
  unpaid: { key: 'settle.payoutHold.status.unpaid', tone: 'warning' },
  released: { key: 'settle.payoutHold.status.released', tone: 'success' },
}

export function PayoutHoldStatusBadge({ status }: { status: PayoutHoldStatus }) {
  const t = useT()
  const { key, tone } = PAYOUT_HOLD[status]
  return <Badge tone={tone}>{t(key)}</Badge>
}

export function PrepaymentStatusBadge({ status }: { status: PrepaymentStatus }) {
  const t = useT()
  const { key, tone } = PREPAYMENT[status]
  return <Badge tone={tone}>{t(key)}</Badge>
}
