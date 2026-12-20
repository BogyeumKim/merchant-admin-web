export const TRANSACTION_QUERY_KEYS = {
  all: ['transaction'] as const,
  list: ['transaction', 'list'] as const,
  summary: ['transaction', 'summary'] as const,
  detail: (id: string) => ['transaction', 'detail', id] as const,
  memo: (id: string) => ['transaction', 'memo', id] as const,
  receipt: (id: string) => ['transaction', 'receipt', id] as const,
  failedList: ['transaction', 'failed', 'list'] as const,
  failedDetail: (id: string) => ['transaction', 'failed', 'detail', id] as const,
  cancelRequestList: ['transaction', 'cancelRequest', 'list'] as const,
  cancelRequestDetail: (id: string) => ['transaction', 'cancelRequest', 'detail', id] as const,
}
