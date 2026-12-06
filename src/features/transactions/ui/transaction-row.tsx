import { exceptionBadge } from '@/entities/scoped-list'
import {
  PAYMENT_METHOD_LABEL,
  paymentSummaryItems,
  TRANSACTION_STATUS_BADGE,
  type Transaction,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { StatusMark } from '@/shared/ui/status-mark'

import { LIST_KINDS } from '../list/list-kinds'

/**
 * 거래 한 줄(SOL·토스 거래 목록: 로고 없이 텍스트 2줄 × 2열). 누르면 거래 상세.
 * - 왼쪽: 이름(굵게) / 회색 "13:07 · 신용카드 · *1234 · 3개월". 여러 가맹점을 함께 보면 이름이 가맹점명이고 카드사는 보조 줄로,
 *   한 가맹점이면 이름이 카드사(없으면 결제수단)다. 분기는 이 한 곳.
 * - 오른쪽: 금액(굵게) / 상태. 승인은 평소 상태라 쓰지 않고(`plainStatuses`) 취소·부분 취소만 배지로 둔다
 *   ("평상 = 회색 글자, 주의 = 배지"). 전체 취소는 금액 앞 "−"와 "취소" 배지를 같이 둔다(색만으로 알리지 않음).
 */
export function TransactionRow({ tx, showMerchant }: { tx: Transaction; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  const method = t(PAYMENT_METHOD_LABEL[tx.method])
  const payer = tx.issuer ?? method
  return (
    <ListRow
      to={`/transactions/history/${encodeURIComponent(tx.id)}`}
      title={showMerchant ? tx.merchantName : payer}
      description={
        <MetaLine
          items={paymentSummaryItems(t, locale, {
            time: tx.approvedAt,
            // 제목이 카드사면 결제수단(신용·체크)을, 가맹점명이면 카드사를 보조 줄에 둔다. 같은 말을 두 번 쓰지 않는다.
            methodText: showMerchant ? payer : tx.issuer === null ? undefined : method,
            ...tx,
          })}
        />
      }
      value={<Amount value={tx.amount} canceled={tx.status === 'canceled'} />}
      valueDescription={exceptionBadge(
        LIST_KINDS.history,
        tx.status,
        <StatusMark
          label={t(TRANSACTION_STATUS_BADGE[tx.status].label)}
          tone={TRANSACTION_STATUS_BADGE[tx.status].tone}
        />,
      )}
    />
  )
}
