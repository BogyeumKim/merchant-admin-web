import { FeatureGate } from '@/entities/menu'
import {
  DeliveryNote,
  LINK_STATUS_BADGE,
  usePaymentRequestDetailData,
  type DeliveryFailureReason,
  type PaymentRequestChannel,
  type PaymentRequestDetail,
} from '@/entities/payment-request'
import {
  CopyableValue,
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  type DetailQuery,
} from '@/entities/transaction'
import { useT, type MessageKey } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Section } from '@/shared/ui/card'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { StatusMark } from '@/shared/ui/status-mark'
import { Timeline, type TimelineItem } from '@/shared/ui/timeline'

import { CHANNEL_CONFIG, historyPath } from '../payment-request/channel'

/**
 * `/transactions/{sms|kakao}-history/:itemId`. 발송 1건의 링크 상태·전달 상태·연결된 거래.
 * 거래 상세와 같은 꼴: [큰 금액 + 상태] → [이름–값 줄: 요청 · 전달 · 결제].
 * "다시 보내기"·"요청 취소"는 서버 계약이 없어 두지 않는다(docs/pending-decisions.md).
 */
export function PaymentRequestDetailPage({ channel, id }: { channel: PaymentRequestChannel; id: string }) {
  const t = useT()
  return (
    <Page>
      <PageHeader title={t('paylink.detail.title')} backTo={historyPath(channel)} />
      <PageContent>
        <FeatureGate feature={CHANNEL_CONFIG[channel].feature}>
          <DetailBody channel={channel} id={id} />
        </FeatureGate>
      </PageContent>
    </Page>
  )
}

export const SmsRequestDetailPage = ({ id }: { id: string }) => <PaymentRequestDetailPage channel="sms" id={id} />
export const KakaoRequestDetailPage = ({ id }: { id: string }) => <PaymentRequestDetailPage channel="kakao" id={id} />

const FAILURE_REASON: Record<DeliveryFailureReason, MessageKey> = {
  invalidNumber: 'paylink.failure.invalidNumber',
  blocked: 'paylink.failure.blocked',
  notKakaoUser: 'paylink.failure.notKakaoUser',
  unknown: 'paylink.failure.unknown',
}

function DetailBody({ channel, id }: { channel: PaymentRequestChannel; id: string }) {
  const t = useT()
  const query = usePaymentRequestDetailData(channel, id)

  if (query.isPending) return <DetailSkeleton />
  if (query.isError) {
    return <DetailError error={query.error} query={query} notFound={{ title: t('paylink.detail.notFound') }} />
  }
  return <DetailContent request={query.data} query={query} />
}

function DetailContent({ request, query }: { request: PaymentRequestDetail; query: DetailQuery }) {
  const t = useT()
  const locale = useLocale()
  const config = CHANNEL_CONFIG[request.channel]
  const { delivery, payment } = request
  const card = [payment?.cardName, payment?.maskedCardNumber].filter(Boolean).join(' ')
  const linkStatus = LINK_STATUS_BADGE[request.linkStatus]

  // 보냄 → (전달 실패) → 결과(결제·취소·만료, 결제한 뒤 취소되면 둘 다). 결과가 아직이면 만료 시각을 앞으로 올 일로 둔다.
  const steps: TimelineItem[] = [
    {
      key: 'sent',
      title: t('paylink.detail.sent'),
      description: formatDateTime(request.sentAt, locale),
      state: 'done',
    },
  ]
  if (delivery?.status === 'failed')
    steps.push({ key: 'delivery', title: t('paylink.delivery.status.failed'), state: 'attention' })
  if (payment)
    steps.push({
      key: 'paid',
      title: t('paylink.status.paid'),
      description: formatDateTime(payment.paidAt, locale),
      state: 'done',
    })
  if (request.linkStatus === 'canceled')
    steps.push({
      key: 'canceled',
      title: t('paylink.status.canceled'),
      description: request.canceledAt && formatDateTime(request.canceledAt, locale),
      state: 'attention',
    })
  else if (!payment && request.expiresAt !== undefined)
    steps.push({
      key: 'expires',
      title: t('paylink.detail.expired'),
      description: formatDateTime(request.expiresAt, locale),
      state: request.linkStatus === 'expired' ? 'attention' : 'upcoming',
    })

  return (
    <>
      <DetailHero caption={request.productName} amount={request.amount} icon={config.icon} query={query}>
        <StatusMark label={t(linkStatus.label)} tone={linkStatus.tone} />
        <DeliveryNote channel={request.channel} delivery={delivery} />
      </DetailHero>

      <Section title={t('paylink.detail.progress')}>
        <Timeline items={steps} />
      </Section>

      <Section title={t('paylink.detail.request')} padding="list">
        <DetailList
          items={[
            { label: t('paylink.detail.merchant'), value: request.merchantName ?? request.merchantId },
            request.maskedCustomerName !== undefined && {
              label: t('paylink.detail.customerName'),
              value: request.maskedCustomerName,
            },
            request.maskedPhone !== undefined && { label: t('paylink.detail.phone'), value: request.maskedPhone },
            { label: t('paylink.detail.channel'), value: t(config.channelLabelKey) },
          ]}
        />
      </Section>

      {delivery && (
        <Section title={t('paylink.detail.delivery')} padding="list">
          <DetailList
            items={[
              { label: t('paylink.detail.deliveryStatus'), value: t(`paylink.delivery.status.${delivery.status}`) },
              delivery.failureReason !== undefined && {
                label: t('paylink.detail.failureReason'),
                value: t(FAILURE_REASON[delivery.failureReason]),
              },
            ]}
          />
        </Section>
      )}

      {payment && (payment.approvalNumber !== undefined || card !== '') && (
        <Section title={t('paylink.detail.payment')} padding="list">
          <DetailList
            items={[
              payment.approvalNumber !== undefined && {
                label: t('paylink.detail.approvalNumber'),
                value: <CopyableValue value={payment.approvalNumber} label={t('paylink.detail.approvalNumber')} />,
              },
              card !== '' && { label: t('paylink.detail.card'), value: card },
            ]}
          />
        </Section>
      )}
    </>
  )
}
