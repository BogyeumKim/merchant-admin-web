import {
  cardIssuerText,
  DetailError,
  DetailList,
  DetailSkeleton,
  formatInstallment,
  PAY_TYPE_LABEL,
  TRANSACTION_STATUS_BADGE,
  useTransactionReceiptData,
  type TransactionReceipt,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card } from '@/shared/ui/card'
import { receiptIcon } from '@/shared/ui/color-icons'
import { IconBadge } from '@/shared/ui/icon-badge'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { LoadFailedRetry } from '@/shared/ui/load-failed-retry'
import { StatusMark } from '@/shared/ui/status-mark'

type ReceiptQuery = ReturnType<typeof useTransactionReceiptData>

/**
 * `/transactions/history/:itemId/receipt`: 거래 한 건의 웹 영수증(매출전표). 공유 버튼은 두지 않는다(사용자 결정 2026-12-06).
 * 거래 상세의 자식 화면이라 넓은 창에서는 오른쪽 칸 안에서 열리고 칸 안 [뒤로]로 상세에 돌아간다(`ListDetailLayout`).
 * 앱이 이 주소를 직접 열 수는 없다(`resolveNavPath`는 `/<tab>/<menuId>/<itemId>`까지): 늘 거래 상세에서 들어온다.
 * 영수증 모양 = 카드 하나에 [상호 · 사업자 정보] / [결제 정보] / [금액, 합계 굵게]를 점선으로 나눈다. 폭은 종이처럼 좁은 가운데 열.
 */
export function TransactionReceiptPage({ id }: { id: string }) {
  const t = useT()
  const query = useTransactionReceiptData(id)

  return (
    <Page>
      <PageHeader title={t('tx.detail.salesSlip')} backTo={`/transactions/history/${encodeURIComponent(id)}`} />
      <PageContent>
        {/* 종이 영수증처럼 가운데 좁은 한 열(최대 26rem ≈ 416px): 넓은 창·오른쪽 칸에서 이름과 값이 양 끝으로 벌어지지 않게.
            로딩·실패 모양도 같은 폭. rem이라 큰 글씨에서는 함께 넓어진다. */}
        <div className="mx-auto flex w-full max-w-[26rem] flex-col gap-6">
          {query.data ? (
            <Receipt receipt={query.data} query={query} />
          ) : query.isError ? (
            // 없는 거래는 빈 상태 안내, 그 밖의 실패는 값 "-" + "불러오지 못했어요 [다시 시도]"(상세 화면과 같은 규칙).
            <DetailError error={query.error} query={query} />
          ) : (
            <DetailSkeleton />
          )}
        </div>
      </PageContent>
    </Page>
  )
}

function Receipt({ receipt, query }: { receipt: TransactionReceipt; query: ReceiptQuery }) {
  const t = useT()
  const locale = useLocale()
  const status = TRANSACTION_STATUS_BADGE[receipt.status]
  const canceled = receipt.status === 'canceled'
  const issuer = cardIssuerText(t, { cardIssuer: receipt.cardIssuer, cardIssuerName: receipt.issuerName })

  return (
    <>
      <Card padding="none" className="divide-y divide-dashed divide-separator">
        <div className="pt-4 pb-2">
          <div className="flex flex-col items-start gap-1 px-6 pt-2 pb-1">
            <div className="mb-3">
              <IconBadge icon={receiptIcon} size="lg" />
            </div>
            {receipt.merchantName !== undefined && (
              <h2 className="text-lg font-bold wrap-anywhere">{receipt.merchantName}</h2>
            )}
            {/* 완료는 쓰지 않고 취소·부분 취소만 보인다(영수증의 평상 상태는 완료). */}
            {receipt.status !== 'completed' && <StatusMark label={t(status.label)} tone={status.tone} />}
          </div>
          <DetailList
            items={[
              receipt.maskedBusinessNumber !== undefined && {
                label: t('tx.receipt.businessNumber'),
                value: receipt.maskedBusinessNumber,
              },
              receipt.maskedRepresentative !== undefined && {
                label: t('tx.receipt.representative'),
                value: receipt.maskedRepresentative,
              },
            ]}
          />
        </div>
        <div className="py-2">
          <DetailList
            items={[
              receipt.approvedAt !== undefined && {
                label: t('tx.receipt.paidAt'),
                value: formatDateTime(receipt.approvedAt, locale),
              },
              receipt.lastCanceledAt !== undefined && {
                label: t('tx.detail.canceledAt'),
                value: formatDateTime(receipt.lastCanceledAt, locale),
              },
              receipt.productName !== undefined && { label: t('tx.detail.product'), value: receipt.productName },
              receipt.payType !== undefined && {
                label: t('tx.detail.payType'),
                value: t(PAY_TYPE_LABEL[receipt.payType]),
              },
              receipt.easyPayProviderName !== undefined && {
                label: t('tx.detail.easyPayProvider'),
                value: receipt.easyPayProviderName,
              },
              issuer !== undefined && { label: t('tx.detail.issuer'), value: issuer },
              receipt.maskedCardNo !== undefined && { label: t('tx.detail.cardLast4'), value: receipt.maskedCardNo },
              receipt.installmentMonths !== undefined && {
                label: t('tx.detail.installment'),
                value: formatInstallment(t, receipt.installmentMonths, locale),
              },
              receipt.approvalNo !== undefined && {
                label: t('tx.detail.approvalNumber'),
                value: receipt.approvalNo,
              },
            ]}
          />
        </div>
        <div className="py-2">
          <DetailList
            // 취소 전표는 나눔(공급가액·부가세·봉사료)도 합계와 같은 "−"라야 더해서 맞는다.
            items={[
              receipt.supplyAmount !== undefined && {
                label: t('tx.detail.supplyAmount'),
                value: <Amount value={receipt.supplyAmount} canceled={canceled} />,
              },
              receipt.vatAmount !== undefined && {
                label: t('tx.detail.vat'),
                value: <Amount value={receipt.vatAmount} canceled={canceled} />,
              },
              receipt.serviceAmount !== undefined &&
                receipt.serviceAmount !== 0 && {
                  label: t('tx.receipt.service'),
                  value: <Amount value={receipt.serviceAmount} canceled={canceled} />,
                },
              {
                label: t('tx.receipt.total'),
                value: <Amount value={receipt.amount} canceled={canceled} className="text-2xl font-bold" />,
              },
              receipt.status === 'partiallyCanceled' && {
                label: t('tx.detail.canceledAmount'),
                value: <Amount value={-receipt.canceledAmount} />,
              },
            ]}
          />
        </div>
        {/* 상세라 "HH:mm 기준 ↻"는 두지 않는다. 다시 받기가 실패했을 때만 다시 시도 줄. */}
        {query.isError && (
          <LoadFailedRetry
            className="px-6 py-4"
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        )}
      </Card>
      <Notice>{t('tx.receipt.notice')}</Notice>
    </>
  )
}
