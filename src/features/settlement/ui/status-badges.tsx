import type { PrepaymentStatus, SettlementStatus } from '@/entities/settlement'
import { useT, type MessageKey } from '@/shared/i18n'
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

export function SettlementStatusBadge({ status }: { status: SettlementStatus }) {
  const t = useT()
  const { key, tone } = SETTLEMENT[status]
  return <Badge tone={tone}>{t(key)}</Badge>
}

/** 상환완료는 끝난 건이라 중립으로 둔다(진행 중인 건이 눈에 띄게). */
const PREPAYMENT: Record<PrepaymentStatus, { key: MessageKey; tone: BadgeTone }> = {
  requested: { key: 'settle.pre.status.requested', tone: 'warning' },
  paid: { key: 'settle.pre.status.paid', tone: 'success' },
  repaying: { key: 'settle.pre.status.repaying', tone: 'warning' },
  repaid: { key: 'settle.pre.status.repaid', tone: 'neutral' },
}

export function PrepaymentStatusBadge({ status }: { status: PrepaymentStatus }) {
  const t = useT()
  const { key, tone } = PREPAYMENT[status]
  return <Badge tone={tone}>{t(key)}</Badge>
}
