import type { PayoutHoldStatus, PrepaymentStatus, SettlementStatus } from '@/entities/settlement'
import { calendarIcon, checkmarkCircleIcon, clockIcon, savingsIcon } from '@/shared/ui/color-icons'
import type { BadgeIcon } from '@/shared/ui/icon-badge'

/** 상태별 그림(줄 왼쪽과 상세 머리): 끝남 = 체크, 기다림 = 달력, 멈춤 = 시계(지급보류 메뉴와 같다). 뜻은 상태 글자가 전한다. */
export const SETTLEMENT_ICON: Record<SettlementStatus, BadgeIcon> = {
  scheduled: calendarIcon,
  paid: checkmarkCircleIcon,
  held: clockIcon,
}
export const PAYOUT_HOLD_ICON: Record<PayoutHoldStatus, BadgeIcon> = {
  held: clockIcon,
  unpaid: clockIcon,
  released: checkmarkCircleIcon,
}
export const PREPAYMENT_ICON: Record<PrepaymentStatus, BadgeIcon> = {
  requested: calendarIcon,
  paid: savingsIcon,
  repaying: savingsIcon,
  repaid: checkmarkCircleIcon,
}
