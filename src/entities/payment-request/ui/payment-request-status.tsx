import { CircleAlert } from 'lucide-react'

import { useT, type MessageKey } from '@/shared/i18n'
import { Badge, type BadgeTone } from '@/shared/ui/badge'

import type { LinkStatus, PaymentRequestChannel, PaymentRequestSummary } from '../api/payment-request-api'

/**
 * 링크 상태 표기. 거래 탭 공통 규칙 "평상 = 회색 글자, 주의 = 배지"(`entities/transaction`의 `StatusMark`와 같음):
 * 발송됨(고객 결제 대기)·결제 완료·취소는 할 일이 없어 회색 글자, 만료만 배지다(고객이 결제하지 않아 다시 보낼지 정해야 한다).
 */
const LINK_STATUS: Record<LinkStatus, { key: MessageKey; tone: BadgeTone | null }> = {
  sent: { key: 'paylink.status.sent', tone: null },
  paid: { key: 'paylink.status.paid', tone: null },
  expired: { key: 'paylink.status.expired', tone: 'neutral' },
  canceled: { key: 'paylink.status.canceled', tone: null },
}

export function LinkStatusMark({ status }: { status: LinkStatus }) {
  const t = useT()
  const { key, tone } = LINK_STATUS[status]
  if (tone) return <Badge tone={tone}>{t(key)}</Badge>
  return <span className="text-sm text-muted-foreground">{t(key)}</span>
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
