import type { FeatureKey } from '@/entities/merchant'
import type { PaymentRequestChannel } from '@/entities/payment-request'
import type { MessageKey } from '@/shared/i18n'
import { chatIcon, kakaoTalkIcon } from '@/shared/ui/color-icons'
import type { BadgeIcon } from '@/shared/ui/icon-badge'

/**
 * 결제 요청 채널별 차이를 한곳에 모은다. 문자·카카오톡 화면은 같은 컴포넌트를 쓰고 이 값만 다르다.
 * `feature`는 서버 기능 키(문자 `smsRequest`, 카카오톡 `kakaoRequest`).
 */
export const CHANNEL_CONFIG: Record<
  PaymentRequestChannel,
  {
    feature: FeatureKey
    icon: BadgeIcon
    requestTitleKey: MessageKey
    historyTitleKey: MessageKey
    sendKey: MessageKey
    channelLabelKey: MessageKey
    /** 고객이 받을 메시지 미리보기 카드를 폼에 둘지(지금은 카카오톡만). 채널 차이를 폼이 채널 이름으로 직접 가르지 않게 여기 둔다. */
    messagePreview: boolean
  }
> = {
  sms: {
    feature: 'smsRequest',
    icon: chatIcon,
    requestTitleKey: 'menu.smsRequest',
    historyTitleKey: 'menu.smsHistory',
    sendKey: 'paylink.form.send.sms',
    channelLabelKey: 'paylink.channel.sms',
    messagePreview: false,
  },
  kakao: {
    feature: 'kakaoRequest',
    icon: kakaoTalkIcon,
    requestTitleKey: 'menu.kakaoRequest',
    historyTitleKey: 'menu.kakaoHistory',
    sendKey: 'paylink.form.send.kakao',
    channelLabelKey: 'paylink.channel.kakao',
    messagePreview: true,
  },
}

/** 메뉴 경로는 카탈로그 id(`sms-request` 등)와 같다. */
export const requestPath = (channel: PaymentRequestChannel) => `/transactions/${channel}-request`
export const historyPath = (channel: PaymentRequestChannel) => `/transactions/${channel}-history`
export const detailPath = (channel: PaymentRequestChannel, id: string) =>
  `${historyPath(channel)}/${encodeURIComponent(id)}`
