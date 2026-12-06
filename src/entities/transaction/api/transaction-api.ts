import { z } from 'zod'

import type { ScopeFilter } from '@/entities/merchant'
import {
  cursorPageWithTotalSchema,
  dummyResponse,
  type CursorPageParams,
  type CursorPageWithTotal,
  type SortOrder,
} from '@/shared/api'

import { PAYMENT_METHODS, TRANSACTION_STATUSES, type PaymentMethod, type TransactionStatusFilter } from '../model/codes'

import { buildTransaction, buildTransactionPage } from './transaction-dummy'

/** 거래 한 건(목록과 상세가 같은 모양). 시각은 ISO 문자열, 금액은 원 단위 정수. */
export const transactionSchema = z.object({
  id: z.string(),
  merchantId: z.string(),
  merchantName: z.string(),
  approvedAt: z.string(),
  approvalNumber: z.string(),
  method: z.enum(PAYMENT_METHODS),
  /** 카드사·간편결제사 이름. 없으면 결제수단 이름을 쓴다. */
  issuer: z.string().nullable(),
  /** 앞 6자리·뒤 4자리 외 마스킹("9999-12**-****-1234"). 간편결제는 없을 수 있다. */
  maskedCardNumber: z.string().nullable(),
  /** 0 = 일시불 */
  installmentMonths: z.number().int().min(0),
  productName: z.string(),
  amount: z.number().int(),
  supplyAmount: z.number().int(),
  vatAmount: z.number().int(),
  status: z.enum(TRANSACTION_STATUSES),
  canceledAt: z.string().nullable(),
  /** 취소된 금액(부분취소면 일부). 취소가 없으면 0. */
  canceledAmount: z.number().int().min(0),
})
export type Transaction = z.infer<typeof transactionSchema>

export type TransactionFilters = {
  /** 한국 날짜 키 YYYY-MM-DD, 양 끝 포함 */
  from: string
  to: string
  /** 고른 범위(총판·대리점·그룹·가맹점). 없으면 계정 전체. */
  scope?: ScopeFilter
  method?: PaymentMethod
  status?: TransactionStatusFilter
  /** 결제 금액 범위(원, 양 끝 포함) */
  minAmount?: number
  maxAmount?: number
  /** 시각 정렬. 없으면 최신순. */
  sort?: SortOrder
  /** 검색어(더미: 가맹점명·승인번호 등). 화면 메모리에만 있고 주소·로그에 남기지 않는다. */
  query?: string
}

/**
 * 목록 응답 `{ items, nextCursor, total }`. `total`은 조건 전체 기준(페이지와 무관):
 * count = 건수, amount = 승인 금액 - 취소 금액(원거래 승인일 기준), canceledCount = 취소·부분취소 건수.
 */
const transactionPageSchema = cursorPageWithTotalSchema(transactionSchema)

/**
 * 서버가 생기면 `apiJson(\`/api/transactions${toQueryString({ from, to, scopeLevel: scope?.level, scopeId: scope?.id,
 * method, status, minAmount, maxAmount, sort, query, cursor, size })}\`, transactionPageSchema, { signal })`로 바꾼다.
 */
export function fetchTransactions(
  filters: TransactionFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPageWithTotal<Transaction>> {
  return dummyResponse(transactionPageSchema, () => buildTransactionPage(filters, page), { signal })
}

/** `GET /api/transactions/:id` 자리. 없으면 404. */
export function fetchTransaction(id: string, signal?: AbortSignal): Promise<Transaction> {
  return dummyResponse(transactionSchema, () => buildTransaction(id), { signal })
}
