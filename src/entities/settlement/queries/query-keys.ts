export const SETTLEMENT_QUERY_KEYS = {
  all: ['settlement'] as const,
  summary: ['settlement', 'summary'] as const,
  list: ['settlement', 'list'] as const,
  detail: ['settlement', 'detail'] as const,
  depositReport: ['settlement', 'depositReport'] as const,
  vatReport: ['settlement', 'vatReport'] as const,
  prepaymentSummary: ['settlement', 'prepayment', 'summary'] as const,
  prepaymentList: ['settlement', 'prepayment', 'list'] as const,
  prepaymentDetail: ['settlement', 'prepayment', 'detail'] as const,
}
