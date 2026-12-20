import { ReceiptText } from 'lucide-react'

import {
  CopyableValue,
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  formatInstallment,
  PAY_TYPE_LABEL,
  TRANSACTION_EVENT_LABEL,
  TRANSACTION_STATUS_BADGE,
  TransactionMemoCard,
  useTransactionData,
  type TransactionEvent,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDateTime, formatDateTimeLabel } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Section } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { StatusMark } from '@/shared/ui/status-mark'

/**
 * `/transactions/history/:id`: 거래 한 건(서버 거래 상세). 위에서 아래로
 * [상호 + 큰 금액 + 상태(부분 취소면 남은 금액)] → [결제·취소 내역(오래된 것부터)] → [결제 정보] → [메모(더미 저장)] → [증빙: 매출전표].
 * 공급가액·부가세·카드사는 서버가 주지 않아 없다. 마스킹 구매자 정보는 받지 않는다(화면에 쓰지 않는 개인정보).
 * 없거나 볼 수 없는 거래(400 `TRANSACTION_NOT_FOUND`)는 "찾을 수 없어요"(`DetailError`).
 * [매출전표]는 웹 영수증 화면(`/transactions/history/:id/receipt`)으로 이어진다.
 * 취소 요청·공유 버튼은 두지 않는다(서버·브리지 계약 없음, docs/pending-decisions.md "거래 상세 동작", 사용자 결정 2026-12-06).
 */
export function TransactionHistoryItemPage({ id }: { id: string }) {
  const t = useT()
  const locale = useLocale()
  const query = useTransactionData(id)
  const { data: tx, error } = query

  /**
   * 이력 한 줄: 이름 = 종류(결제·취소·부분 취소), 값 = 금액(취소는 "−") + 그 아래 회색 시각. 시각을 금액에 붙여 두어
   * 큰 글씨에서 값이 다음 줄로 내려가도 어느 사건의 시각인지 함께 간다. 같은 종류가 여러 번(부분 취소 두 번)이라 줄 키는 순번이다.
   */
  const eventItem = (event: TransactionEvent, index: number) => ({
    key: String(index),
    label: t(TRANSACTION_EVENT_LABEL[event.type]),
    value: (
      <span className="flex flex-col items-end">
        <Amount value={event.type === 'approval' ? event.amount : -event.amount} />
        <span className="text-sm font-normal text-muted-foreground">{formatDateTimeLabel(event.at, locale)}</span>
      </span>
    ),
  })

  const body = () => {
    if (!tx) {
      if (error) return <DetailError error={error} query={query} />
      return <DetailSkeleton />
    }
    const badge = TRANSACTION_STATUS_BADGE[tx.status]
    const installment = tx.installmentMonths
    return (
      <>
        <DetailHero
          caption={tx.merchantName ?? tx.merchantId}
          amount={tx.amount}
          canceled={tx.status === 'canceled'}
          query={query}
        >
          <StatusMark label={t(badge.label)} tone={badge.tone} />
          {tx.status === 'partiallyCanceled' && (
            <span className="text-sm text-muted-foreground">
              {t('tx.detail.remaining')} <Amount value={tx.remainingAmount} />
            </span>
          )}
        </DetailHero>

        {tx.events.length > 0 && (
          <Section title={t('tx.detail.historySection')} padding="list">
            <DetailList items={tx.events.map((event, index) => eventItem(event, index))} />
          </Section>
        )}

        <Section title={t('tx.detail.paymentSection')} padding="list">
          <DetailList
            items={[
              tx.approvalNo !== undefined && {
                label: t('tx.detail.approvalNumber'),
                value: <CopyableValue value={tx.approvalNo} label={t('tx.detail.approvalNumber')} />,
              },
              tx.orderNo !== undefined && {
                label: t('tx.detail.orderNo'),
                value: <CopyableValue value={tx.orderNo} label={t('tx.detail.orderNo')} />,
              },
              { label: t('tx.detail.approvedAt'), value: formatDateTime(tx.approvedAt, locale) },
              tx.payType !== undefined && { label: t('tx.detail.payType'), value: t(PAY_TYPE_LABEL[tx.payType]) },
              tx.maskedCardNo !== undefined && { label: t('tx.detail.cardLast4'), value: tx.maskedCardNo },
              installment !== undefined && {
                label: t('tx.detail.installment'),
                value: formatInstallment(t, installment, locale),
              },
              tx.productName !== undefined && { label: t('tx.detail.product'), value: tx.productName },
              tx.terminalNo !== undefined && { label: t('tx.detail.terminalNo'), value: tx.terminalNo },
            ]}
          />
        </Section>

        <TransactionMemoCard transactionId={tx.transactionId} />

        {/* 거래 한 건의 웹 영수증(자식 주소). 월 단위 서류 발급은 전체메뉴 탭. */}
        <Section title={t('tx.detail.documentSection')} padding="list">
          <RowList inset="none">
            <li>
              <ListRow
                to={`/transactions/history/${encodeURIComponent(tx.transactionId)}/receipt`}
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
