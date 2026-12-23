import { receiptIcon } from '@/shared/ui/color-icons'
import { exceptionBadge } from '@/widgets/scoped-list'
import {
  formatInstallment,
  PAY_TYPE_LABEL,
  PAY_TYPE_ICON,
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
 * - 왼쪽: 결제 유형 아이콘(유형별 색, 장식) · 상품명(없으면 결제 유형) / 회색 "13:07 · 단말기 · *1234 · 3개월".
 *   시각은 마지막 상태 시각(취소되면 취소 시각)이라 날짜 묶음과 같다. 여러 가맹점을 함께 보면 맨 아래 작은 줄에 가맹점명.
 *   부분 취소는 보조 줄 끝에 "결제 20,000원 · 취소 13,000원"을 붙인다(오른쪽 금액은 남은 금액이라 원금·취소액을 함께 보인다).
 * - 오른쪽: 금액 / 상태. 완료는 회색 글자, 취소·부분 취소는 배지("평상 = 회색 글자, 주의 = 배지").
 *   전체 취소는 결제 금액 앞 "−"와 "취소" 배지를 같이 둔다(색만으로 알리지 않음), 부분 취소는 남은 금액.
 * 카드사 이름·카드 종류는 서버가 코드·원값만 줘서 보이지 않는다.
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
  const payType = tx.payType && t(PAY_TYPE_LABEL[tx.payType])
  const badge = TRANSACTION_STATUS_BADGE[tx.status]
  const partial = tx.status === 'partiallyCanceled'
  const installment = tx.installmentMonths ?? 0
  return (
    <ListRow
      to={`/transactions/history/${encodeURIComponent(tx.transactionId)}`}
      // 모르는 결제 유형이면 일반 영수증 아이콘(행 높이·구분선 자리가 다른 행과 같게).
      icon={tx.payType ? PAY_TYPE_ICON[tx.payType] : receiptIcon}
      chevron={false}
      title={<RowName>{tx.productName ?? payType ?? t('tx.row.untitled')}</RowName>}
      description={
        <MetaLine
          items={[
            (showDate ? formatDateTimeLabel : formatTime)(tx.transactedAt, locale),
            // 상품명이 없어 제목이 결제 유형이면 같은 말을 되풀이하지 않는다.
            tx.productName !== undefined && payType,
            tx.maskedCardNo && `*${tx.maskedCardNo}`,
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
