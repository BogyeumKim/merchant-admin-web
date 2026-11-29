export const CASH_RECEIPT_QUERY_KEYS = {
  all: ['cashReceipt'] as const,
  list: ['cashReceipt', 'list'] as const,
  detail: (id: string) => ['cashReceipt', 'detail', id] as const,
}
