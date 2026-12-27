import { exceptionBadge } from '@/widgets/scoped-list'
import {
  formatInstallment,
  TRANSACTION_STATUS_BADGE,
  transactionRowText,
  type Transaction,
} from '@/entities/transaction'
import { Message, useT } from '@/shared/i18n'
import { formatDateTimeLabel, formatTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { ListRow, RowName } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { StatusMark } from '@/shared/ui/status-mark'

import { LIST_KINDS } from '../list/list-kinds'

/**
 * 거래 한 줄(결제 한 건 = 한 줄, 서버 거래내역). 누르면 거래 상세.
 * - 왼쪽: 상품명(없으면 카드 → 페이 이름) / 회색 "13:07 · 카카오페이 · 신한카드 *1234 · 3개월". 순서는 `transactionRowText`(사용자 결정 2026-12-27).
 *   시각은 마지막 상태 시각(취소되면 취소 시각)이라 날짜 묶음과 같다. 여러 가맹점을 함께 보면 맨 아래 작은 줄에 가맹점명.
 *   부분 취소는 보조 줄 끝에 "결제 20,000원 · 취소 13,000원"을 붙인다(오른쪽 금액은 남은 금액이라 원금·취소액을 함께 보인다).
 * - 오른쪽: 금액 / 상태. 완료는 회색 글자, 취소·부분 취소는 배지("평상 = 회색 글자, 주의 = 배지").
 *   전체 취소는 결제 금액 앞 "−"와 "취소" 배지를 같이 둔다(색만으로 알리지 않음), 부분 취소는 남은 금액.
 */
export function TransactionRow({
  tx,
  showMerchant,
  showDate = false,
}: {
  tx: Transaction
  showMerchant: boolean
  /** 날짜 묶음 없이 여러 날을 이어 보일 때(탭 첫 화면) 시각 앞에 날짜를 붙인다. */
  showDate?: boolean
}) {
  const t = useT()
  const locale = useLocale()
  const text = transactionRowText(t, tx)
  const badge = TRANSACTION_STATUS_BADGE[tx.status]
  const partial = tx.status === 'partiallyCanceled'
  const installment = tx.installmentMonths ?? 0
  return (
    <ListRow
      to={`/transactions/history/${encodeURIComponent(tx.transactionId)}`}
      chevron={false}
      title={<RowName>{text.title ?? t('tx.row.untitled')}</RowName>}
      description={
        <MetaLine
          items={[
            (showDate ? formatDateTimeLabel : formatTime)(tx.transactedAt, locale),
            text.easyPay,
            text.card,
            text.terminal,
            installment >= 2 && formatInstallment(t, installment, locale),
            partial && (
              // MetaLine 토큰은 flex라 span으로 감싸야 글자와 금액 사이 빈칸이 남는다.
              <span key="paid">
                <Message k="tx.row.paid" vars={{ amount: <Amount value={tx.amount} /> }} />
              </span>
            ),
            partial && (
              <span key="canceled">
                <Message k="tx.row.canceled" vars={{ amount: <Amount value={tx.canceledAmount} /> }} />
              </span>
            ),
          ]}
        />
      }
      caption={showMerchant ? <RowName>{tx.merchantName ?? tx.merchantId}</RowName> : undefined}
      value={<Amount value={partial ? tx.remainingAmount : tx.amount} canceled={tx.status === 'canceled'} />}
      valueDescription={exceptionBadge(
        LIST_KINDS.history,
        tx.status,
        <StatusMark label={t(badge.label)} tone={badge.tone} />,
      )}
    />
  )
}
