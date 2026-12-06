import {
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  FAILURE_REASON_TEXT,
  formatInstallment,
  issuerLabelKey,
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
 * `/transactions/failed/:id`: 실패한 결제 시도 한 건.
 * [상호 + 큰 금액 + "실패"] → [안내: 사유(쉬운 말) + 다음에 할 일] → [결제 정보: 시도 시각 · 응답 코드 · …].
 * 사유는 안내 한 곳에만 쓴다(사유 줄·"실패 사유" 묶음을 따로 두면 같은 말이 세 번 나온다).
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
        <DetailHero caption={item.merchantName} amount={item.amount} query={query}>
          <Badge tone="danger">{t('tx.failed.badge')}</Badge>
        </DetailHero>

        <Notice tone="warning" title={t(reason.title)}>
          {t(reason.hint)}
        </Notice>

        <Section title={t('tx.detail.paymentSection')} padding="list">
          <DetailList
            items={[
              { label: t('tx.failed.attemptedAt'), value: formatDateTime(item.attemptedAt, locale) },
              // 응답 코드는 카드사·고객센터 문의용이라 사유 안내(쉬운 말)와 따로 결제 정보에 둔다.
              { label: t('tx.failed.responseCode'), value: item.responseCode },
              { label: t('tx.detail.method'), value: t(PAYMENT_METHOD_LABEL[item.method]) },
              item.issuer !== null && { label: t(issuerLabelKey(item.method)), value: item.issuer },
              item.maskedCardNumber !== null && { label: t('tx.detail.cardNumber'), value: item.maskedCardNumber },
              { label: t('tx.detail.installment'), value: formatInstallment(t, item.installmentMonths, locale) },
              { label: t('tx.detail.product'), value: item.productName },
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
