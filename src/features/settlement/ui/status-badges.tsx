import type { PayoutHoldStatus, PrepaymentStatus, SettlementStatus } from '@/entities/settlement'
import { useT, type MessageKey } from '@/shared/i18n'
import { todayKey } from '@/shared/lib/date'
import type { BadgeTone } from '@/shared/ui/badge'
import { StatusMark } from '@/shared/ui/status-mark'

/**
 * 정산 탭 상태 표시 한 곳. 상태는 늘 글자로 쓴다(색만으로 알리지 않음).
 * - 평상 상태(입금 예정·완료, 해제, 선지급 진행)는 회색 글자: 목록 줄 오른쪽 보조 값(`ListRow valueDescription`)과
 *   상세 큰 금액 아래에 그대로 놓인다(토스·SOL 줄의 회색 보조 값).
 * - 손이 가야 하는 예외(보류·지급보류·미입금)만 배지로 올려 눈에 띄게 한다. 목록 줄 규칙은 "평상 = 회색 글자, 주의 = 배지" 하나라
 *   주의 배지는 한 가지 색(warning)이다: 빨강은 브랜드 주 동작·오류와 겹치고, 보류·미입금은 실패가 아니라 풀리기를 기다리는 상태다
 *   (docs/pending-decisions.md 7번 "대기 warning"). 정산 달력의 보류 표시(◆)도 같은 색이다.
 */
type StatusLook = { key: MessageKey; tone?: BadgeTone }

const SETTLEMENT: Record<SettlementStatus, StatusLook> = {
  scheduled: { key: 'settle.status.scheduled' },
  paid: { key: 'settle.status.paid' },
  held: { key: 'settle.status.held', tone: 'warning' },
}

/** 지급보류·미입금은 풀리기를 기다리는 주의 상태라 배지, 해제는 끝난 건이라 회색 글자. */
const PAYOUT_HOLD: Record<PayoutHoldStatus, StatusLook> = {
  held: { key: 'settle.payoutHold.status.held', tone: 'warning' },
  unpaid: { key: 'settle.payoutHold.status.unpaid', tone: 'warning' },
  released: { key: 'settle.payoutHold.status.released' },
}

/** 선지급은 신청·지급·상환 모두 정해진 흐름이라 예외가 없다(글자만). */
const PREPAYMENT: Record<PrepaymentStatus, StatusLook> = {
  requested: { key: 'settle.pre.status.requested' },
  paid: { key: 'settle.pre.status.paid' },
  repaying: { key: 'settle.pre.status.repaying' },
  repaid: { key: 'settle.pre.status.repaid' },
}

/** 거래 탭과 같은 상태 표기 부품(`StatusMark`) 하나로 그린다. */
function StatusLabel({ look }: { look: StatusLook }) {
  const t = useT()
  return <StatusMark label={t(look.key)} tone={look.tone} />
}

/**
 * 입금예정 중 입금일이 오늘인 건은 "오늘 입금 예정"으로 쓴다(토스 등 국내 금융 앱 관행).
 * 돈이 실제로 들어오기 전이라 "입금완료"로 앞당기지 않고, 화면이 아니라 입금일(데이터)로 가른다.
 */
export function SettlementStatusBadge({ status, depositDate }: { status: SettlementStatus; depositDate: string }) {
  const look = SETTLEMENT[status]
  const dueToday = status === 'scheduled' && depositDate === todayKey()
  return <StatusLabel look={dueToday ? { key: 'settle.status.dueToday' } : look} />
}

export function PayoutHoldStatusBadge({ status }: { status: PayoutHoldStatus }) {
  return <StatusLabel look={PAYOUT_HOLD[status]} />
}

export function PrepaymentStatusBadge({ status }: { status: PrepaymentStatus }) {
  return <StatusLabel look={PREPAYMENT[status]} />
}
