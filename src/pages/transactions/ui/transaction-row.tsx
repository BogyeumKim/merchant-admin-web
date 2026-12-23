import { exceptionBadge } from '@/widgets/scoped-list'
import {
  cardTitle,
  formatInstallment,
  PAY_TYPE_LABEL,
  productText,
  TRANSACTION_STATUS_BADGE,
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
 * - 왼쪽: 카드사 + 카드 끝자리("신한카드 *1234") / 회색 "13:07 · 상품명 · 3개월"(상품명이 없으면 단말기 번호). 가맹점이 거래를 찾는 단서(카드·상품·금액)를
 *   먼저 두고, 거의 늘 같은 결제 유형은 글자·그림 모두 상세에만 둔다(사용자 지시 2026-12-23).
 *   시각은 마지막 상태 시각(취소되면 취소 시각)이라 날짜 묶음과 같다. 여러 가맹점을 함께 보면 맨 아래 작은 줄에 가맹점명.
 *   부분 취소는 보조 줄 끝에 "결제 20,000원 · 취소 13,000원"을 붙인다(오른쪽 금액은 남은 금액이라 원금·취소액을 함께 보인다).
 * - 오른쪽: 금액 / 상태. 완료는 회색 글자, 취소·부분 취소는 배지("평상 = 회색 글자, 주의 = 배지").
 *   전체 취소는 결제 금액 앞 "−"와 "취소" 배지를 같이 둔다(색만으로 알리지 않음), 부분 취소는 남은 금액.
 * 카드 정보가 없으면 제목은 상품명, 그것도 없으면 결제 유형이다.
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
  const card = cardTitle(t, tx)
  const product = productText(t, tx)
  const badge = TRANSACTION_STATUS_BADGE[tx.status]
  const partial = tx.status === 'partiallyCanceled'
  const installment = tx.installmentMonths ?? 0
  return (
    <ListRow
      to={`/transactions/history/${encodeURIComponent(tx.transactionId)}`}
      chevron={false}
      title={<RowName>{card ?? product ?? t(tx.payType ? PAY_TYPE_LABEL[tx.payType] : 'tx.row.untitled')}</RowName>}
      description={
        <MetaLine
          items={[
            (showDate ? formatDateTimeLabel : formatTime)(tx.transactedAt, locale),
            // 카드 정보가 없어 제목이 상품명이면 같은 말을 되풀이하지 않는다.
            card !== undefined && product && <RowName key="product">{product}</RowName>,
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
