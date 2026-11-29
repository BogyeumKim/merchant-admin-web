import { CircleAlert } from 'lucide-react'

import { useT, type MessageKey } from '@/shared/i18n'
import { Badge, type BadgeTone } from '@/shared/ui/badge'

import type { LinkStatus, PaymentRequestChannel, PaymentRequestSummary } from '../api/payment-request-api'

/** 링크 상태 배지. 대기(발송됨) warning, 완료 success, 만료·취소 neutral(docs/pending-decisions.md 7번). */
const LINK_STATUS: Record<LinkStatus, { key: MessageKey; tone: BadgeTone }> = {
  sent: { key: 'paylink.status.sent', tone: 'warning' },
  paid: { key: 'paylink.status.paid', tone: 'success' },
  expired: { key: 'paylink.status.expired', tone: 'neutral' },
  canceled: { key: 'paylink.status.canceled', tone: 'neutral' },
}

export function LinkStatusBadge({ status }: { status: LinkStatus }) {
  const t = useT()
  const { key, tone } = LINK_STATUS[status]
  return <Badge tone={tone}>{t(key)}</Badge>
}

const FAILED_KEY: Record<PaymentRequestChannel, MessageKey> = {
  sms: 'paylink.delivery.failed.sms',
  kakao: 'paylink.delivery.failed.kakao',
}

/**
 * 메시지 전달 상태 보조 줄(링크 상태와 다른 축). 정상 전달이면 아무것도 그리지 않는다.
 * 실패는 아이콘 + 빨간 글자(색만으로 알리지 않음).
 */
export function DeliveryNote({
  channel,
  delivery,
}: {
  channel: PaymentRequestChannel
  delivery: PaymentRequestSummary['delivery']
}) {
  const t = useT()
  if (delivery.status === 'failed') {
    return (
      <span className="inline-flex items-start gap-1 text-sm font-medium text-destructive">
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t(FAILED_KEY[channel])}
      </span>
    )
  }
  return null
}
