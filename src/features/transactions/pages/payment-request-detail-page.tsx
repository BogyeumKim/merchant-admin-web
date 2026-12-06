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
  const linkStatus = LINK_STATUS_BADGE[request.linkStatus]

  return (
    <>
      <DetailHero caption={request.productName} amount={request.amount} query={query}>
        <StatusMark label={t(linkStatus.label)} tone={linkStatus.tone} />
        <DeliveryNote channel={request.channel} delivery={delivery} />
      </DetailHero>

      <Section title={t('paylink.detail.request')} padding="list">
        <DetailList
          items={[
            { label: t('paylink.detail.customerName'), value: request.maskedCustomerName },
            { label: t('paylink.detail.phone'), value: request.maskedPhone },
            { label: t('paylink.detail.channel'), value: t(config.channelLabelKey) },
            { label: t('paylink.detail.sentAt'), value: formatDateTime(request.sentAt, locale) },
            // 결제 서버가 만료 시각을 주는지 미정(docs/pending-decisions.md 17번). 없으면 행을 그리지 않는다.
            request.expiresAt !== null && {
              label: t('paylink.detail.expiresAt'),
              value: formatDateTime(request.expiresAt, locale),
            },
            request.canceledAt !== null && {
              label: t('paylink.detail.canceledAt'),
              value: formatDateTime(request.canceledAt, locale),
            },
          ]}
        />
      </Section>

      <Section title={t('paylink.detail.delivery')} padding="list">
        <DetailList
          items={[
            {
              label: t('paylink.detail.deliveryStatus'),
              value:
                delivery.status === 'failed'
                  ? t('paylink.delivery.status.failed')
                  : t('paylink.delivery.status.delivered'),
            },
            delivery.failureReason !== null && {
              label: t('paylink.detail.failureReason'),
              value: t(FAILURE_REASON[delivery.failureReason]),
            },
          ]}
        />
      </Section>

      {payment && (
        <Section title={t('paylink.detail.payment')} padding="list">
          <DetailList
            items={[
              { label: t('paylink.detail.paidAt'), value: formatDateTime(payment.paidAt, locale) },
              {
                label: t('paylink.detail.approvalNumber'),
                value: <CopyableValue value={payment.approvalNumber} label={t('paylink.detail.approvalNumber')} />,
              },
              { label: t('paylink.detail.card'), value: `${payment.cardName} ${payment.maskedCardNumber}` },
            ]}
          />
        </Section>
      )}
    </>
  )
}
