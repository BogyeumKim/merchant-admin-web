import type { MessageKey } from '@/shared/i18n'
import type { BadgeTone } from '@/shared/ui/badge'

import type { LinkStatus } from '../api/payment-request-api'

/**
 * 링크 상태 표기(`StatusMark`). 거래 탭 공통 규칙 "평상 = 회색 글자, 주의 = 배지":
 * 발송됨(고객 결제 대기)·결제 완료·취소는 할 일이 없어 회색 글자(`tone: null`), 만료만 배지다(고객이 결제하지 않아 다시 보낼지 정해야 한다).
 */
export const LINK_STATUS_BADGE: Record<LinkStatus, { label: MessageKey; tone: BadgeTone | null }> = {
  sent: { label: 'paylink.status.sent', tone: null },
  paid: { label: 'paylink.status.paid', tone: null },
  expired: { label: 'paylink.status.expired', tone: 'neutral' },
  canceled: { label: 'paylink.status.canceled', tone: null },
}
