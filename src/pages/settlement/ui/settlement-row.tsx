import type { SettlementItem } from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { ListRow } from '@/shared/ui/list-row'

import { formatDateRange } from '../lib/settlement-format'
import { SETTLEMENT_LOOK } from '../lib/status-look'
import { SettlementStatusBadge } from './status-badges'

/**
 * 정산 한 건(정산 내역 목록·정산 달력 아래 목록 공용). 입금일은 날짜 묶음 머리에 있다.
 * 2단 줄: 왼쪽 굵은 이름 + 회색 보조 줄, 오른쪽 굵은 입금액 + 회색 상태(보류만 배지).
 * - 여러 가맹점을 함께 보면 이름 = 가맹점, 보조 줄 = 매출 기간(같은 날 여러 줄을 가맹점으로 가른다).
 * - 한 가맹점이면 이름 = 매출 기간(가맹점 이름은 모든 줄이 같아 정보가 없다).
 */
export function SettlementRow({ item, showMerchant }: { item: SettlementItem; showMerchant: boolean }) {
  const t = useT()
  const locale = useLocale()
  const sales = t('settle.history.sales', { range: formatDateRange(item.salesFrom, item.salesTo, locale) })
  return (
    <ListRow
      to={`/settlement/history/${item.id}`}
      icon={SETTLEMENT_LOOK[item.status].icon}
      iconTone={SETTLEMENT_LOOK[item.status].tone}
      chevron={false}
      title={showMerchant ? item.merchantName : sales}
      description={showMerchant ? sales : undefined}
      value={<Amount value={item.amount} />}
      valueDescription={<SettlementStatusBadge status={item.status} depositDate={item.depositDate} />}
    />
  )
}
