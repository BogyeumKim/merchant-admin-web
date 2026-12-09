import { Bell, CreditCard, Megaphone, ShieldCheck, WalletMinimal, type LucideIcon } from 'lucide-react'

import { NOTIFICATION_CATEGORIES, type NotificationCategory } from '@/entities/notification'
import type { IconBadgeTone } from '@/shared/ui/icon-badge'

/** 알림 화면이 고를 수 있는 값: 분류 하나 또는 전체. */
export type NotificationChoice = NotificationCategory | 'all'

export const NOTIFICATION_CHOICES: readonly NotificationChoice[] = ['all', ...NOTIFICATION_CATEGORIES]

/**
 * 분류별 아이콘·범주색(카탈로그 범주색 규칙과 같다): 결제 violet, 정산 indigo, 공지 amber.
 * 보안은 맞는 범주색이 없고 세 레퍼런스 앱 모두 보안·로그인 안내를 무채색으로 두어 tone 없음(무채색).
 * 전체도 여러 분류를 모으므로 무채색 종.
 */
export const NOTIFICATION_LOOK: Record<NotificationChoice, { icon: LucideIcon; tone?: IconBadgeTone }> = {
  all: { icon: Bell },
  payment: { icon: CreditCard, tone: 'violet' },
  settlement: { icon: WalletMinimal, tone: 'indigo' },
  notice: { icon: Megaphone, tone: 'amber' },
  security: { icon: ShieldCheck },
}
