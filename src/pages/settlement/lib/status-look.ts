import { Banknote, CalendarClock, CircleCheck, CirclePause, type LucideIcon } from 'lucide-react'

import type { PayoutHoldStatus, PrepaymentStatus, SettlementStatus } from '@/entities/settlement'
import type { IconBadgeTone } from '@/shared/ui/icon-badge'

type IconLook = { icon: LucideIcon; tone: IconBadgeTone }
const DONE: IconLook = { icon: CircleCheck, tone: 'teal' }
const WAITING: IconLook = { icon: CalendarClock, tone: 'indigo' }
const STOPPED: IconLook = { icon: CirclePause, tone: 'amber' }

/** 상태별 아이콘·색(줄 왼쪽과 상세 머리). 달력 표시와 같은 뜻: 끝남 = 청록, 기다림 = 남색, 멈춤 = 주황 계열. */
export const SETTLEMENT_LOOK: Record<SettlementStatus, IconLook> = { scheduled: WAITING, paid: DONE, held: STOPPED }
export const PAYOUT_HOLD_LOOK: Record<PayoutHoldStatus, IconLook> = { held: STOPPED, unpaid: STOPPED, released: DONE }
export const PREPAYMENT_LOOK: Record<PrepaymentStatus, IconLook> = {
  requested: WAITING,
  paid: { icon: Banknote, tone: 'indigo' },
  repaying: { icon: Banknote, tone: 'violet' },
  repaid: DONE,
}
