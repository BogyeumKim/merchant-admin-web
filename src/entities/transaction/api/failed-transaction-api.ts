import { z } from 'zod'

import { scopeParams, type ScopeFilter } from '@/entities/merchant'
import {
  ApiError,
  apiJson,
  countAmountSchema,
  cursorPageSchema,
  toQueryString,
  type CursorPage,
  type CursorPageParams,
  type ListTotal,
  type SortOrder,
} from '@/shared/api'

import { PAY_TYPES, type CardIssuer } from '../model/codes'
import { transactionSearchTerm } from '../model/transaction-query'

import { cardFields } from './transaction-api'

/** 승인되지 않은 결제 시도 한 건(서버 `/api/transactions/failed/**`). 서버는 값이 없는 항목을 빼고 보낸다. */
const failedTransactionSchema = z.object({
  id: z.string(),
  merchantId: z.string(),
  merchantName: z.string().optional(),
  attemptedAt: z.string(),
  payType: z.enum(PAY_TYPES).optional().catch(undefined),
  amount: z.number().int(),
  installmentMonths: z.number().int().min(0).optional(),
  ...cardFields,
  /** 결제사가 준 결과 문구 그대로. 사유를 묶는 표가 없어 웹이 바꿔 쓰지 않는다. */
  reasonMessage: z.string().optional(),
  /** 카드사·결제사에 문의할 때 쓰는 원래 응답 코드 */
  responseCode: z.string().optional(),
})
export type FailedTransaction = z.infer<typeof failedTransactionSchema>

export type FailedTransactionFilters = {
  from: string
  to: string
  scope?: ScopeFilter
  cardIssuer?: CardIssuer
  /** 결제하려던 금액 범위(원, 양 끝 포함) */
  minAmount?: number
  maxAmount?: number
  /** 시각 정렬. 없으면 최신순. */
  sort?: SortOrder
  /** 검색칸 글자(거래내역과 같은 규칙). 화면 메모리에만 있고 주소·로그에 남기지 않는다. */
  query?: string
}

const failedParams = ({ from, to, scope, cardIssuer, minAmount, maxAmount, query }: FailedTransactionFilters) => ({
  from,
  to,
  ...scopeParams(scope),
  cardIssuer,
  minAmount,
  maxAmount,
  q: transactionSearchTerm(query),
})

const failedTransactionPageSchema = cursorPageSchema(failedTransactionSchema)

export function fetchFailedTransactions(
  filters: FailedTransactionFilters,
  { cursor, size }: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<FailedTransaction>> {
  const sort = filters.sort === 'oldest' ? 'oldest' : undefined
  return apiJson(
    `/api/transactions/failed${toQueryString({ ...failedParams(filters), sort, cursor, size })}`,
    failedTransactionPageSchema,
    { signal },
  )
}

/** 목록과 같은 조건의 건수. 오늘 하루로 부르면 앱 홈의 "오늘 결제 실패" 건수와 같다. */
export function fetchFailedTransactionSummary(
  filters: FailedTransactionFilters,
  signal?: AbortSignal,
): Promise<ListTotal> {
  return apiJson(`/api/transactions/failed/summary${toQueryString(failedParams(filters))}`, countAmountSchema, {
    signal,
  })
}

export function fetchFailedTransaction(id: string, signal?: AbortSignal): Promise<FailedTransaction> {
  // 결제 실패 번호는 숫자다. 서버는 숫자가 아니면 "없음"이 아닌 형식 오류로 답한다.
  if (!/^\d{1,18}$/.test(id)) return Promise.reject(new ApiError({ status: 400, code: 'FAILED_TRANSACTION_NOT_FOUND' }))
  return apiJson(`/api/transactions/failed/${encodeURIComponent(id)}`, failedTransactionSchema, { signal })
}
