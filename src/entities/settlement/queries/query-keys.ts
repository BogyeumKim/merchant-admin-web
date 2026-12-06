export const SETTLEMENT_QUERY_KEYS = {
  all: ['settlement'] as const,
  holds: ['settlement', 'holds'] as const,
  list: ['settlement', 'list'] as const,
  detail: ['settlement', 'detail'] as const,
  depositReport: ['settlement', 'depositReport'] as const,
  depositTrend: ['settlement', 'depositTrend'] as const,
  vatReport: ['settlement', 'vatReport'] as const,
  calendar: ['settlement', 'calendar'] as const,
  payoutHolds: ['settlement', 'payoutHolds'] as const,
  prepaymentList: ['settlement', 'prepayment', 'list'] as const,
  prepaymentDetail: ['settlement', 'prepayment', 'detail'] as const,
}
