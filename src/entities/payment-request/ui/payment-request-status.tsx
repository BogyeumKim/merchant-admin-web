import { ErrorCircle24Regular } from '@fluentui/react-icons/headless/svg/error-circle'

import { useT, type MessageKey } from '@/shared/i18n'

import type { PaymentRequestChannel, PaymentRequestSummary } from '../api/payment-request-api'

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
  delivery: PaymentRequestSummary['delivery'] | undefined
}) {
  const t = useT()
  if (delivery?.status === 'failed') {
    return (
      <span className="inline-flex items-start gap-1 text-sm font-medium text-destructive">
        <ErrorCircle24Regular className="size-icon-16 h-text-line shrink-0" aria-hidden />
        {t(FAILED_KEY[channel])}
      </span>
    )
  }
  return null
}
