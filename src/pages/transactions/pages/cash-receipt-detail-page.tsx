import { useCashReceiptDetailData, type CashReceiptDetail } from '@/entities/cash-receipt'
import {
  CopyableValue,
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  type DetailQuery,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Section } from '@/shared/ui/card'
import { receiptIcon } from '@/shared/ui/color-icons'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { StatusMark } from '@/shared/ui/status-mark'

import { PAYMENT_METHOD_LABEL, PURPOSE_LABEL, PURPOSE_ICON, STATUS_BADGE } from '../model/cash-receipt-labels'

const LIST_PATH = '/transactions/cash-receipts'

/**
 * `/transactions/cash-receipts/:itemId`: 조회 전용. 다시 발행·취소 버튼은 두지 않는다.
 * 거래 상세와 같은 꼴: [큰 금액 + 상태] → [이름–값 줄: 발행 정보 · 금액 정보] → [원거래 줄].
 * 기능 상태(cashReceipt)는 상위 메뉴 라우트의 `MenuItemGate`가 목록과 함께 감싼다(URL로 바로 열어도 같은 안내).
 */
export function CashReceiptDetailPage({ id }: { id: string }) {
  const t = useT()
  const query = useCashReceiptDetailData(id)

  return (
    <Page>
      <PageHeader title={t('cashReceipt.detailTitle')} backTo={LIST_PATH} />
      <PageContent>
        {query.isPending ? (
          <DetailSkeleton />
        ) : query.isError ? (
          <DetailError error={query.error} query={query} notFound={{ title: t('cashReceipt.notFound') }} />
        ) : (
          <CashReceiptDetailContent receipt={query.data} query={query} />
        )}
      </PageContent>
    </Page>
  )
}

function CashReceiptDetailContent({ receipt, query }: { receipt: CashReceiptDetail; query: DetailQuery }) {
  const t = useT()
  const locale = useLocale()
  const canceled = receipt.status === 'canceled'
  const status = STATUS_BADGE[receipt.status]
  const original = receipt.originalTransaction

  return (
    <>
      <DetailHero
        caption={t(PURPOSE_LABEL[receipt.purpose])}
        amount={receipt.amount}
        canceled={canceled}
        icon={PURPOSE_ICON[receipt.purpose]}
        sample
        query={query}
      >
        <StatusMark label={t(status.label)} tone={status.tone} />
      </DetailHero>

      <Section title={t('cashReceipt.section.issue')} padding="list">
        <DetailList
          items={[
            {
              label: t('cashReceipt.field.approvalNumber'),
              value: <CopyableValue value={receipt.approvalNumber} label={t('cashReceipt.field.approvalNumber')} />,
            },
            { label: t('cashReceipt.field.identifier'), value: receipt.maskedIdentifier },
            { label: t('cashReceipt.field.purpose'), value: t(PURPOSE_LABEL[receipt.purpose]) },
            { label: t('cashReceipt.field.issuedAt'), value: formatDateTime(receipt.issuedAt, locale) },
            receipt.canceledAt !== null && {
              label: t('cashReceipt.field.canceledAt'),
              value: formatDateTime(receipt.canceledAt, locale),
            },
          ]}
        />
      </Section>

      <Section title={t('cashReceipt.section.amount')} padding="list">
        <DetailList
          items={[
            { label: t('cashReceipt.field.supplyAmount'), value: <Amount value={receipt.supplyAmount} /> },
            { label: t('cashReceipt.field.vat'), value: <Amount value={receipt.vat} /> },
            { label: t('cashReceipt.field.serviceFee'), value: <Amount value={receipt.serviceFee} /> },
            {
              label: t('cashReceipt.field.total'),
              value: <Amount value={receipt.amount} canceled={canceled} />,
            },
          ]}
        />
      </Section>

      <Section title={t('cashReceipt.section.original')} padding={original ? 'list' : 'default'}>
        {original ? (
          <RowList inset="none">
            <li>
              {/* 거래내역 상세 경로(`/transactions/history/:id`)는 거래내역 화면이 만든다. 취소 요청 상세의 "원거래 보기"와 같은 줄. */}
              <ListRow
                to={`/transactions/history/${encodeURIComponent(original.id)}`}
                icon={receiptIcon}
                title={t('cashReceipt.original.view')}
                description={
                  <MetaLine
                    className="tabular-nums"
                    items={[
                      t(PAYMENT_METHOD_LABEL[original.paymentMethod]),
                      `${t('cashReceipt.field.approvalNumber')} ${original.approvalNumber}`,
                    ]}
                  />
                }
              />
            </li>
          </RowList>
        ) : (
          <p className="text-sm text-muted-foreground">{t('cashReceipt.original.none')}</p>
        )}
      </Section>

      <Notice>{t('cashReceipt.pcOnly')}</Notice>
    </>
  )
}
