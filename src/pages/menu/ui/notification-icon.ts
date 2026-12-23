import { NOTIFICATION_CATEGORIES, type NotificationCategory } from '@/entities/notification'
import { alertIcon, calendarIcon, megaphoneLoudIcon, receiptIcon, shieldCheckmarkIcon } from '@/shared/ui/color-icons'
import type { BadgeIcon } from '@/shared/ui/icon-badge'

/** 알림 화면이 고를 수 있는 값: 분류 하나 또는 전체. */
export type NotificationChoice = NotificationCategory | 'all'

export const NOTIFICATION_CHOICES: readonly NotificationChoice[] = ['all', ...NOTIFICATION_CATEGORIES]

/** 분류별 그림. 같은 뜻의 메뉴(카탈로그)와 같다. */
export const NOTIFICATION_ICON: Record<NotificationChoice, BadgeIcon> = {
  all: alertIcon,
  payment: receiptIcon,
  settlement: calendarIcon,
  notice: megaphoneLoudIcon,
  security: shieldCheckmarkIcon,
}
