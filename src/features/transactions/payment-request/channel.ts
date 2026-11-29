import type { FeatureKey } from '@/entities/merchant'
import type { PaymentRequestChannel } from '@/entities/payment-request'
import type { MessageKey } from '@/shared/i18n'

/**
 * 결제 요청 채널별 차이를 한곳에 모은다. 문자·카카오톡 화면은 같은 컴포넌트를 쓰고 이 값만 다르다.
 * `feature`는 서버 기능 키(문자 `smsRequest`, 카카오톡 `kakaoRequest`).
 */
export const CHANNEL_CONFIG: Record<
  PaymentRequestChannel,
  {
    feature: FeatureKey
    requestTitleKey: MessageKey
    historyTitleKey: MessageKey
    sendKey: MessageKey
    channelLabelKey: MessageKey
  }
> = {
  sms: {
    feature: 'smsRequest',
    requestTitleKey: 'menu.smsRequest',
    historyTitleKey: 'menu.smsHistory',
    sendKey: 'paylink.form.send.sms',
    channelLabelKey: 'paylink.channel.sms',
  },
  kakao: {
    feature: 'kakaoRequest',
    requestTitleKey: 'menu.kakaoRequest',
    historyTitleKey: 'menu.kakaoHistory',
    sendKey: 'paylink.form.send.kakao',
    channelLabelKey: 'paylink.channel.kakao',
  },
}

/** 메뉴 경로는 카탈로그 id(`sms-request` 등)와 같다. */
export const requestPath = (channel: PaymentRequestChannel) => `/transactions/${channel}-request`
export const historyPath = (channel: PaymentRequestChannel) => `/transactions/${channel}-history`
export const detailPath = (channel: PaymentRequestChannel, id: string) =>
  `${historyPath(channel)}/${encodeURIComponent(id)}`

/** 작은 문구 보간: "{amount}부터 보낼 수 있어요". i18n에 보간이 생기면 그쪽으로 옮긴다. */
export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match)
