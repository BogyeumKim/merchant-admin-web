import {
  PAYMENT_METHOD_ICON,
  PAYMENT_METHOD_LABEL,
  paymentSummaryItems,
  TRANSACTION_STATUS_BADGE,
  type Transaction,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'

/**
 * 거래 한 줄(거래내역 목록과 거래 탭 첫 화면의 최근 거래가 같이 쓴다). 누르면 거래 상세.
 * [결제수단 아이콘] 카드사 / "13:07 · 일시불 · *1234" / (가맹점명) … 금액 (취소 배지)
 */
export function TransactionRow({ tx, showMerchant }: { tx: Transaction; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  const badge = TRANSACTION_STATUS_BADGE[tx.status]
  return (
    <ListRow
      to={`/transactions/history/${encodeURIComponent(tx.id)}`}
      icon={PAYMENT_METHOD_ICON[tx.method]}
      iconLabel={t(PAYMENT_METHOD_LABEL[tx.method])}
      title={tx.issuer ?? t(PAYMENT_METHOD_LABEL[tx.method])}
      description={<MetaLine items={paymentSummaryItems(t, locale, { time: tx.approvedAt, ...tx })} />}
      caption={showMerchant ? tx.merchantName : undefined}
      value={<Amount value={tx.amount} canceled={tx.status === 'canceled'} />}
      // 승인은 평소 상태라 배지를 달지 않는다(행마다 "승인"이 붙으면 소음). 취소·부분취소만 표시.
      valueDescription={
        tx.status === 'approved' ? undefined : <Badge tone={badge.tone ?? undefined}>{t(badge.label)}</Badge>
      }
    />
  )
}
