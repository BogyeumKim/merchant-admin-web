import { ReceiptText } from 'lucide-react'

import {
  CopyableValue,
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  formatInstallment,
  issuerLabelKey,
  PAYMENT_METHOD_LABEL,
  TRANSACTION_STATUS_BADGE,
  TransactionMemoCard,
  useTransactionData,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Section } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { StatusMark } from '@/shared/ui/status-mark'

/**
 * `/transactions/history/:id`: 거래 한 건(토스·SOL 거래 상세). 위에서 아래로
 * [상호 + 큰 금액 + 상태] → [이름–값 줄: 취소 정보 · 결제 정보 · 금액 정보] → [메모(더미 저장)] → [증빙: 매출전표].
 * [매출전표]는 웹 영수증 화면(`/transactions/history/:id/receipt`)으로 이어진다.
 * 취소 요청·공유 버튼은 두지 않는다(서버·브리지 계약 없음, docs/pending-decisions.md "거래 상세 동작", 사용자 결정 2026-12-06).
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
        <DetailHero caption={tx.merchantName} amount={tx.amount} canceled={tx.status === 'canceled'} query={query}>
          <StatusMark label={t(badge.label)} tone={badge.tone} />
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
              {
                label: t('tx.detail.approvalNumber'),
                value: <CopyableValue value={tx.approvalNumber} label={t('tx.detail.approvalNumber')} />,
              },
              { label: t('tx.detail.approvedAt'), value: formatDateTime(tx.approvedAt, locale) },
              { label: t('tx.detail.method'), value: t(PAYMENT_METHOD_LABEL[tx.method]) },
              tx.issuer !== null && { label: t(issuerLabelKey(tx.method)), value: tx.issuer },
              tx.maskedCardNumber !== null && { label: t('tx.detail.cardNumber'), value: tx.maskedCardNumber },
              { label: t('tx.detail.installment'), value: formatInstallment(t, tx.installmentMonths, locale) },
              { label: t('tx.detail.product'), value: tx.productName },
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

        <TransactionMemoCard transactionId={tx.id} />

        {/* 거래 한 건의 웹 영수증(자식 주소). 월 단위 서류 발급은 전체메뉴 탭. */}
        <Section title={t('tx.detail.documentSection')} padding="list">
          <RowList inset="none">
            <li>
              <ListRow
                to={`/transactions/history/${encodeURIComponent(tx.id)}/receipt`}
                icon={ReceiptText}
                title={t('tx.detail.salesSlip')}
              />
            </li>
          </RowList>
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
