import {
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  formatInstallment,
  PAYMENT_METHOD_LABEL,
  TRANSACTION_STATUS_BADGE,
  useTransactionData,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { Section } from '@/shared/ui/card'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/**
 * `/transactions/history/:id`: 거래 한 건. 취소 요청·영수증 공유 버튼은 서버 계약이 없어 두지 않는다
 * (docs/pending-decisions.md "거래 상세 동작").
 */
export function TransactionHistoryItemPage({ id }: { id: string }) {
  const t = useT()
  const locale = useLocale()
  const query = useTransactionData(id)
  const { data: tx, error } = query

  const body = () => {
    if (!tx) {
      if (error) return <DetailError error={error} query={query} />
      return <DetailSkeleton />
    }
    const badge = TRANSACTION_STATUS_BADGE[tx.status]
    const remaining = tx.amount - tx.canceledAmount
    return (
      <>
        <DetailHero caption={tx.productName} amount={tx.amount} canceled={tx.status === 'canceled'} query={query}>
          <Badge tone={badge.tone ?? undefined}>{t(badge.label)}</Badge>
          {tx.status === 'partiallyCanceled' && (
            <span className="text-sm text-muted-foreground">
              {t('tx.detail.remaining')} <Amount value={remaining} />
            </span>
          )}
        </DetailHero>

        {tx.canceledAt !== null && (
          <Section title={t('tx.detail.cancelSection')} padding="list">
            <DetailList
              items={[
                { label: t('tx.detail.canceledAt'), value: formatDateTime(tx.canceledAt, locale) },
                { label: t('tx.detail.canceledAmount'), value: <Amount value={-tx.canceledAmount} /> },
              ]}
            />
          </Section>
        )}

        <Section title={t('tx.detail.paymentSection')} padding="list">
          <DetailList
            items={[
              { label: t('tx.detail.status'), value: t(badge.label) },
              { label: t('tx.detail.approvalNumber'), value: tx.approvalNumber },
              { label: t('tx.detail.approvedAt'), value: formatDateTime(tx.approvedAt, locale) },
              { label: t('tx.detail.method'), value: t(PAYMENT_METHOD_LABEL[tx.method]) },
              tx.issuer !== null && { label: t('tx.detail.issuer'), value: tx.issuer },
              tx.maskedCardNumber !== null && { label: t('tx.detail.cardNumber'), value: tx.maskedCardNumber },
              { label: t('tx.detail.installment'), value: formatInstallment(t, tx.installmentMonths, locale) },
              { label: t('tx.detail.product'), value: tx.productName },
              { label: t('tx.detail.merchant'), value: tx.merchantName },
            ]}
          />
        </Section>

        <Section title={t('tx.detail.amountSection')} padding="list">
          <DetailList
            items={[
              { label: t('tx.detail.amount'), value: <Amount value={tx.amount} /> },
              { label: t('tx.detail.supplyAmount'), value: <Amount value={tx.supplyAmount} /> },
              { label: t('tx.detail.vat'), value: <Amount value={tx.vatAmount} /> },
            ]}
          />
        </Section>
      </>
    )
  }

  return (
    <Page>
      <PageHeader title={t('tx.detail.title')} backTo="/transactions/history" />
      <PageContent>{body()}</PageContent>
    </Page>
  )
}
