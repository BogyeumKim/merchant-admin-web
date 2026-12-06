import { ReceiptText } from 'lucide-react'

import {
  CANCEL_REJECT_REASON_LABEL,
  CANCEL_REQUEST_STATUS_BADGE,
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  PAYMENT_METHOD_LABEL,
  useCancelRequestData,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { Section } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/** `/transactions/cancel-requests/:id`: 취소 요청 한 건의 처리 상태와 원거래 링크. */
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
        <DetailHero caption={t('tx.cancel.cancelAmount')} amount={item.cancelAmount} query={query}>
          <Badge tone={badge.tone}>{t(badge.label)}</Badge>
          <span className="text-sm text-muted-foreground">{t(partial ? 'tx.cancel.partial' : 'tx.cancel.full')}</span>
        </DetailHero>

        {item.status === 'rejected' && (
          <Notice tone="danger" title={t('tx.cancel.rejectedTitle')}>
            {item.rejectReason ? t(CANCEL_REJECT_REASON_LABEL[item.rejectReason]) : t('tx.cancel.rejectedUnknown')}
          </Notice>
        )}
        {pending && <Notice>{t('tx.cancel.pendingNotice')}</Notice>}

        <Section title={t('tx.cancel.requestSection')} padding="list">
          <DetailList
            items={[
              { label: t('tx.detail.status'), value: t(badge.label) },
              { label: t('tx.cancel.requestedAt'), value: formatDateTime(item.requestedAt, locale) },
              item.processedAt !== null && {
                label: t(item.status === 'rejected' ? 'tx.cancel.rejectedAt' : 'tx.cancel.completedAt'),
                value: formatDateTime(item.processedAt, locale),
              },
              { label: t('tx.cancel.type'), value: t(partial ? 'tx.cancel.partial' : 'tx.cancel.full') },
              { label: t('tx.cancel.cancelAmount'), value: <Amount value={item.cancelAmount} /> },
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
              item.issuer !== null && { label: t('tx.detail.issuer'), value: item.issuer },
              { label: t('tx.detail.merchant'), value: item.merchantName },
            ]}
          />
          <RowList inset="none" className="border-t border-separator">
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
