import { ReceiptText } from 'lucide-react'

import {
  CANCEL_REJECT_REASON_LABEL,
  CANCEL_REQUEST_STATUS_BADGE,
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  issuerLabelKey,
  PAYMENT_METHOD_LABEL,
  useCancelRequestData,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { CARD_DIVIDER_CLASS, Section } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { StatusMark } from '@/shared/ui/status-mark'

/**
 * `/transactions/cancel-requests/:id`: 취소 요청 한 건의 처리 상태와 원거래 링크.
 * [상호 + 취소 요청 금액(큰 글자) + 상태] → [요청 정보] → [원거래 + 원거래 보기]. 요청 금액은 큰 금액이 이미 말하므로 줄로 다시 쓰지 않는다.
 */
export function CancelRequestPage({ id }: { id: string }) {
  const t = useT()
  const locale = useLocale()
  const query = useCancelRequestData(id)
  const { data: item, error } = query

  const body = () => {
    if (!item) {
      if (error) return <DetailError error={error} query={query} />
      return <DetailSkeleton />
    }
    const badge = CANCEL_REQUEST_STATUS_BADGE[item.status]
    const partial = item.cancelAmount < item.originalAmount
    const pending = item.status === 'requested' || item.status === 'processing'
    return (
      <>
        <DetailHero caption={item.merchantName} amount={item.cancelAmount} query={query}>
          {/* 상태와 취소 방식은 서로 다른 값이라 가운뎃점으로 나눈다(회색 글자 둘이 붙으면 "처리 중 부분 취소" 한 말로 읽힌다). */}
          <MetaLine
            className="text-sm text-muted-foreground"
            items={[
              <StatusMark key="status" label={t(badge.label)} tone={badge.tone} />,
              t(partial ? 'tx.cancel.partial' : 'tx.cancel.full'),
            ]}
          />
        </DetailHero>

        {item.status === 'rejected' && (
          <Notice tone="warning" title={t('tx.cancel.rejectedTitle')}>
            {item.rejectReason ? t(CANCEL_REJECT_REASON_LABEL[item.rejectReason]) : t('tx.cancel.rejectedUnknown')}
          </Notice>
        )}
        {pending && <Notice>{t('tx.cancel.pendingNotice')}</Notice>}

        <Section title={t('tx.cancel.requestSection')} padding="list">
          <DetailList
            items={[
              { label: t('tx.cancel.requestedAt'), value: formatDateTime(item.requestedAt, locale) },
              item.processedAt !== null && {
                label: t(item.status === 'rejected' ? 'tx.cancel.rejectedAt' : 'tx.cancel.completedAt'),
                value: formatDateTime(item.processedAt, locale),
              },
              { label: t('tx.cancel.type'), value: t(partial ? 'tx.cancel.partial' : 'tx.cancel.full') },
              item.rejectReason !== null && {
                label: t('tx.cancel.rejectReason'),
                value: t(CANCEL_REJECT_REASON_LABEL[item.rejectReason]),
              },
            ]}
          />
        </Section>

        <Section title={t('tx.cancel.originalSection')} padding="list">
          <DetailList
            items={[
              { label: t('tx.detail.approvedAt'), value: formatDateTime(item.transactionApprovedAt, locale) },
              { label: t('tx.cancel.originalAmount'), value: <Amount value={item.originalAmount} /> },
              { label: t('tx.detail.method'), value: t(PAYMENT_METHOD_LABEL[item.method]) },
              item.issuer !== null && { label: t(issuerLabelKey(item.method)), value: item.issuer },
            ]}
          />
          <RowList inset="none" className={CARD_DIVIDER_CLASS}>
            <li>
              <ListRow
                to={`/transactions/history/${encodeURIComponent(item.transactionId)}`}
                icon={ReceiptText}
                title={t('tx.cancel.viewOriginal')}
              />
            </li>
          </RowList>
        </Section>
      </>
    )
  }

  return (
    <Page>
      <PageHeader title={t('tx.cancel.title')} backTo="/transactions/cancel-requests" />
      <PageContent>{body()}</PageContent>
    </Page>
  )
}
