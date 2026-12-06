import {
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  FAILURE_REASON_TEXT,
  formatInstallment,
  PAYMENT_METHOD_LABEL,
  useFailedTransactionData,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Badge } from '@/shared/ui/badge'
import { Section } from '@/shared/ui/card'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/**
 * `/transactions/failed/:id`: 실패한 결제 시도 한 건. 사유(쉬운 말 + 응답 코드)와 다음에 할 일을 안내한다.
 * "다시 결제 요청" 버튼은 두지 않는다(계약 없음, 안내 문구만).
 */
export function FailedTransactionPage({ id }: { id: string }) {
  const t = useT()
  const locale = useLocale()
  const query = useFailedTransactionData(id)
  const { data: item, error } = query

  const body = () => {
    if (!item) {
      if (error) return <DetailError error={error} query={query} />
      return <DetailSkeleton />
    }
    const reason = FAILURE_REASON_TEXT[item.reason]
    return (
      <>
        <DetailHero caption={item.productName} amount={item.amount} query={query}>
          <Badge tone="danger">{t('tx.failed.badge')}</Badge>
        </DetailHero>

        <Notice tone="warning" title={t(reason.title)}>
          {t(reason.hint)}
        </Notice>

        <Section title={t('tx.failed.reasonSection')} padding="list">
          <DetailList
            items={[
              { label: t('tx.failed.reason'), value: t(reason.title) },
              { label: t('tx.failed.responseCode'), value: item.responseCode },
            ]}
          />
        </Section>

        <Section title={t('tx.detail.paymentSection')} padding="list">
          <DetailList
            items={[
              { label: t('tx.failed.attemptedAt'), value: formatDateTime(item.attemptedAt, locale) },
              { label: t('tx.detail.method'), value: t(PAYMENT_METHOD_LABEL[item.method]) },
              item.issuer !== null && { label: t('tx.detail.issuer'), value: item.issuer },
              item.maskedCardNumber !== null && { label: t('tx.detail.cardNumber'), value: item.maskedCardNumber },
              { label: t('tx.detail.installment'), value: formatInstallment(t, item.installmentMonths, locale) },
              { label: t('tx.detail.product'), value: item.productName },
              { label: t('tx.detail.merchant'), value: item.merchantName },
            ]}
          />
        </Section>
      </>
    )
  }

  return (
    <Page>
      <PageHeader title={t('tx.failed.title')} backTo="/transactions/failed" />
      <PageContent>{body()}</PageContent>
    </Page>
  )
}
