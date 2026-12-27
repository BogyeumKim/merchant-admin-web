import type { SettlementItem } from '@/entities/settlement'
import { Message, useT } from '@/shared/i18n'
import { formatMonthDayRange } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { ListRow, RowName } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'

import { SettlementStatusBadge } from './status-badges'

/**
 * 정산 한 건(정산 내역 목록·정산 달력 아래 목록 공용). 입금일은 날짜 묶음 머리에 있다.
 * 왼쪽 굵은 이름 + 회색 "결제 1,234,000원 · 수수료 36,000원"(얼마를 팔아 얼마가 빠졌는지), 오른쪽 굵은 입금액 + 회색 상태.
 * 결제 = 매출 − 취소, 수수료 = 부가세 포함. 선지급·기타 차감은 있는 줄에만 더해 줄 안의 값이 입금액과 맞는다.
 * - 여러 가맹점을 함께 보면 이름 = 가맹점, 보조 줄 맨 앞 = 매출 기간(같은 날 여러 줄을 가맹점으로 가른다).
 * - 한 가맹점이면 이름 = 매출 기간(가맹점 이름은 모든 줄이 같아 정보가 없다).
 * - 정산 준비 중(`preparing`)인 예정 줄은 금액이 모두 바뀔 값이라 "-"로 두고, 같은 금액이 나오는 상세로도 보내지 않는다.
 */
export function SettlementRow({
  item,
  showMerchant,
  preparing,
}: {
  item: SettlementItem
  showMerchant: boolean
  preparing: boolean
}) {
  const t = useT()
  const locale = useLocale()
  const prepaid = item.prepaidAmount + item.prepaidFee
  const sales = t('settle.history.sales', { range: formatMonthDayRange(item.salesFrom, item.salesTo, locale) })
  const title = showMerchant ? <RowName>{item.merchantName ?? item.merchantId}</RowName> : sales
  const status = <SettlementStatusBadge status={item.status} depositDate={item.depositDate} />
  if (preparing && item.status === 'scheduled') {
    return (
      <ListRow
        title={title}
        description={showMerchant && sales}
        value={<Amount unavailable label={t('common.notReady')} />}
        valueDescription={status}
      />
    )
  }
  return (
    <ListRow
      to={`/settlement/history/${item.id}`}
      chevron={false}
      title={title}
      description={
        <MetaLine
          items={[
            showMerchant && sales,
            <span key="net">
              <Message
                k="settle.history.net"
                vars={{ amount: <Amount value={item.grossSales - item.cancelAmount} /> }}
              />
            </span>,
            <span key="fee">
              <Message k="settle.history.fee" vars={{ amount: <Amount value={item.fee + item.feeVat} /> }} />
            </span>,
            prepaid !== 0 && (
              <span key="prepaid">
                {t('settle.detail.prepaid')} <Amount value={prepaid} />
              </span>
            ),
            item.otherDeduction !== 0 && (
              <span key="other">
                {t('settle.detail.other')} <Amount value={item.otherDeduction} />
              </span>
            ),
          ]}
        />
      }
      value={<Amount value={item.amount} />}
      valueDescription={status}
    />
  )
}
