import { dummyMerchantIdsInScope } from '@/entities/merchant'
import { paginateDummy, type CursorPageParams, type ListTotal } from '@/shared/api'

import type { PayoutHoldFilters, PayoutHoldItem } from './payout-hold-api'
import { allPayoutHolds } from './settlement-dummy'

/**
 * 미입금·지급보류 더미. 정산 더미가 고정 시드로 만든 보류 계획(`HOLD_PLANS`)을 그대로 쓴다:
 * 정산 상세·보류 배너와 같은 건이 같은 사유로 보이게. 서버 API가 생기면 이 파일을 지운다.
 */
export function buildPayoutHoldPage(filters: PayoutHoldFilters, page: CursorPageParams) {
  const merchantIds = dummyMerchantIdsInScope(filters.scope)
  const rows: PayoutHoldItem[] = allPayoutHolds()
    .filter(
      ({ settlement, status }) =>
        settlement.depositDate >= filters.from &&
        settlement.depositDate <= filters.to &&
        (merchantIds === null || merchantIds.has(settlement.merchantId)) &&
        (filters.status === undefined || status === filters.status) &&
        (filters.minAmount === undefined || settlement.amount >= filters.minAmount) &&
        (filters.maxAmount === undefined || settlement.amount <= filters.maxAmount),
    )
    .map(({ settlement, reason, status, releaseDate }) => ({
      id: `hold-${settlement.id}`,
      settlementId: settlement.id,
      merchantId: settlement.merchantId,
      merchantName: settlement.merchantName,
      depositDate: settlement.depositDate,
      amount: settlement.amount,
      status,
      reason,
      releaseDate,
    }))
  const total: ListTotal = {
    count: rows.length,
    amount: rows.reduce((sum, row) => sum + row.amount, 0),
    canceledCount: 0,
  }
  return { ...paginateDummy(rows, page), total }
}
