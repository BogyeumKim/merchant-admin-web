import type { ReactNode } from 'react'
import { FileQuestion, ReceiptText } from 'lucide-react'
import { useParams } from 'react-router'

import { useCashReceiptDetailData, type CashReceiptDetail } from '@/entities/cash-receipt'
import { MenuItemGate } from '@/entities/menu'
import { useT } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { Card, Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { Skeleton } from '@/shared/ui/skeleton'

import { PAYMENT_METHOD_LABEL, PURPOSE_LABEL, STATUS_BADGE } from '../model/cash-receipt-labels'

const LIST_PATH = '/transactions/cash-receipts'

/** `/transactions/cash-receipts/:receiptId`: 조회 전용. 다시 발행·취소 버튼은 두지 않는다. */
export function CashReceiptDetailPage() {
  // 발행 내역 메뉴와 같은 기능 상태(cashReceipt)를 따른다. URL로 직접 열어도 숨김·막힘 안내가 나온다.
  return (
    <MenuItemGate tab="transactions" menuId="cash-receipts">
      <CashReceiptDetailBody />
    </MenuItemGate>
  )
}

function CashReceiptDetailBody() {
  const t = useT()
  const { receiptId = '' } = useParams()
  const query = useCashReceiptDetailData(receiptId)

  return (
    <Page>
      <PageHeader title={t('cashReceipt.detailTitle')} backTo={LIST_PATH} />
      <PageContent>
        {query.isPending ? (
          <Card>
            <div role="status" className="flex flex-col gap-3">
              <span className="sr-only">{t('common.loading')}</span>
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-4 w-2/5" />
            </div>
          </Card>
        ) : query.isError ? (
          <Card padding="none">
            {query.error.status === 404 ? (
              <EmptyState icon={FileQuestion} title={t('cashReceipt.notFound')} />
            ) : (
              <ErrorState error={query.error} onRetry={() => void query.refetch()} />
            )}
          </Card>
        ) : (
          <CashReceiptDetailContent receipt={query.data} />
        )}
      </PageContent>
    </Page>
  )
}

function CashReceiptDetailContent({ receipt }: { receipt: CashReceiptDetail }) {
  const t = useT()
  const locale = useLocale()
  const canceled = receipt.status === 'canceled'
  const status = STATUS_BADGE[receipt.status]
  const original = receipt.originalTransaction

  return (
    <>
      <Card>
        <div className="flex flex-wrap gap-2">
          <Badge tone={status.tone}>{t(status.label)}</Badge>
          <Badge tone="neutral">{t(PURPOSE_LABEL[receipt.purpose])}</Badge>
        </div>
        {/* 금액은 줄바꿈하지 않으므로(Amount nowrap) 큰 글씨에서 화면 폭을 넘지 않게 3xl 토큰을 화면 폭 9%로 묶는다. */}
        <p className="text-3xl text-[length:min(var(--text-3xl),9vw)] font-bold">
          <Amount value={receipt.amount} canceled={canceled} />
        </p>
        <p className="text-sm text-muted-foreground tabular-nums">{formatDateTime(receipt.issuedAt, locale)}</p>
      </Card>

      <Section title={t('cashReceipt.section.issue')}>
        <dl className="flex flex-col gap-3">
          <Field label={t('cashReceipt.field.approvalNumber')}>{receipt.approvalNumber}</Field>
          <Field label={t('cashReceipt.field.identifier')}>{receipt.maskedIdentifier}</Field>
          <Field label={t('cashReceipt.field.purpose')}>{t(PURPOSE_LABEL[receipt.purpose])}</Field>
          <Field label={t('cashReceipt.field.issuedAt')}>{formatDateTime(receipt.issuedAt, locale)}</Field>
          {receipt.canceledAt && (
            <Field label={t('cashReceipt.field.canceledAt')}>{formatDateTime(receipt.canceledAt, locale)}</Field>
          )}
        </dl>
      </Section>

      <Section title={t('cashReceipt.section.amount')}>
        <dl className="flex flex-col gap-3">
          <Field label={t('cashReceipt.field.supplyAmount')}>
            <Amount value={receipt.supplyAmount} />
          </Field>
          <Field label={t('cashReceipt.field.vat')}>
            <Amount value={receipt.vat} />
          </Field>
          <Field label={t('cashReceipt.field.serviceFee')}>
            <Amount value={receipt.serviceFee} />
          </Field>
          <Field label={t('cashReceipt.field.total')} strong className="border-t border-separator pt-3">
            <Amount value={receipt.amount} canceled={canceled} />
          </Field>
        </dl>
      </Section>

      <Section title={t('cashReceipt.section.original')} padding={original ? 'list' : 'default'}>
        {original ? (
          <RowList>
            <li>
              {/* 거래내역 상세 경로(`/transactions/history/:id`)는 거래내역 화면이 만든다. */}
              <ListRow
                icon={ReceiptText}
                to={`/transactions/history/${encodeURIComponent(original.id)}`}
                title={t('cashReceipt.original.view')}
                description={
                  <span className="tabular-nums">
                    {t(PAYMENT_METHOD_LABEL[original.paymentMethod])} · {t('cashReceipt.field.approvalNumber')}{' '}
                    {original.approvalNumber}
                  </span>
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

/** 정의 목록 한 줄: 왼쪽 라벨(회색), 오른쪽 값. 큰 글씨에서 자리가 모자라면 값이 다음 줄로 내려간다. */
function Field({
  label,
  strong = false,
  className,
  children,
}: {
  label: string
  strong?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1', className)}>
      <dt className={strong ? 'text-base font-semibold' : 'text-sm text-muted-foreground'}>{label}</dt>
      <dd className={strong ? 'ml-auto text-lg font-bold tabular-nums' : 'ml-auto text-base tabular-nums'}>
        {children}
      </dd>
    </div>
  )
}
