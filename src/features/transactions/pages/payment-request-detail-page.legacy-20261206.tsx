import type { ReactNode } from 'react'
import { SearchX } from 'lucide-react'

import { FeatureGate } from '@/entities/menu'
import {
  DeliveryNote,
  LINK_STATUS_BADGE,
  usePaymentRequestDetailData,
  type DeliveryFailureReason,
  type PaymentRequestChannel,
  type PaymentRequestDetail,
} from '@/entities/payment-request'
import { useT, type MessageKey } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card, Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state.legacy-20261207'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { StatusMark } from '@/shared/ui/status-mark'

import { CHANNEL_CONFIG, historyPath } from '../payment-request/channel'

/**
 * `/transactions/{sms|kakao}-history/:itemId`. 발송 1건의 링크 상태·전달 상태·연결된 거래.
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

  if (query.isPending) return <ListSkeleton rows={4} icon={false} />
  if (query.isError) {
    if (query.error.status === 404) {
      return (
        <Card padding="none">
          <EmptyState icon={SearchX} title={t('paylink.detail.notFound')} />
        </Card>
      )
    }
    return (
      <Card padding="none">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    )
  }
  return <DetailContent request={query.data} />
}

function DetailContent({ request }: { request: PaymentRequestDetail }) {
  const t = useT()
  const locale = useLocale()
  const config = CHANNEL_CONFIG[request.channel]
  const { delivery, payment } = request

  return (
    <>
      <Card className="gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusMark
            label={t(LINK_STATUS_BADGE[request.linkStatus].label)}
            tone={LINK_STATUS_BADGE[request.linkStatus].tone}
          />
          <DeliveryNote channel={request.channel} delivery={delivery} />
        </div>
        <p className="text-base break-words text-muted-foreground">{request.productName}</p>
        <p className="text-3xl font-bold">
          <Amount value={request.amount} />
        </p>
      </Card>

      <Section title={t('paylink.detail.request')}>
        <InfoList>
          <InfoRow label={t('paylink.detail.customerName')}>{request.maskedCustomerName}</InfoRow>
          <InfoRow label={t('paylink.detail.phone')}>
            <span className="tabular-nums">{request.maskedPhone}</span>
          </InfoRow>
          <InfoRow label={t('paylink.detail.channel')}>{t(config.channelLabelKey)}</InfoRow>
          <InfoRow label={t('paylink.detail.sentAt')}>{formatDateTime(request.sentAt, locale)}</InfoRow>
          {/* 결제 서버가 만료 시각을 주는지 미정(docs/pending-decisions.md 17번). 없으면 행을 그리지 않는다. */}
          {request.expiresAt && (
            <InfoRow label={t('paylink.detail.expiresAt')}>{formatDateTime(request.expiresAt, locale)}</InfoRow>
          )}
          {request.canceledAt && (
            <InfoRow label={t('paylink.detail.canceledAt')}>{formatDateTime(request.canceledAt, locale)}</InfoRow>
          )}
        </InfoList>
      </Section>

      <Section title={t('paylink.detail.delivery')}>
        <InfoList>
          <InfoRow label={t('paylink.detail.deliveryStatus')}>
            {delivery.status === 'failed'
              ? t('paylink.delivery.status.failed')
              : t('paylink.delivery.status.delivered')}
          </InfoRow>
          {delivery.failureReason && (
            <InfoRow label={t('paylink.detail.failureReason')}>{t(FAILURE_REASON[delivery.failureReason])}</InfoRow>
          )}
        </InfoList>
      </Section>

      {payment && (
        <Section title={t('paylink.detail.payment')}>
          <InfoList>
            <InfoRow label={t('paylink.detail.paidAt')}>{formatDateTime(payment.paidAt, locale)}</InfoRow>
            <InfoRow label={t('paylink.detail.approvalNumber')}>
              <span className="tabular-nums">{payment.approvalNumber}</span>
            </InfoRow>
            <InfoRow label={t('paylink.detail.card')}>
              <span className="tabular-nums">
                {payment.cardName} {payment.maskedCardNumber}
              </span>
            </InfoRow>
          </InfoList>
        </Section>
      )}
    </>
  )
}

function InfoList({ children }: { children: ReactNode }) {
  return <dl className="flex flex-col gap-3">{children}</dl>
}

/** 라벨 왼쪽, 값 오른쪽. 큰 글씨에서 자리가 모자라면 값이 다음 줄로 내려간다. */
function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="ml-auto text-right text-base font-medium break-words">{children}</dd>
    </div>
  )
}
