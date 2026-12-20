import { z } from 'zod'

import { ApiError, dummyResponse } from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

import { buildTransactionMemo, saveDummyTransactionMemo } from './transaction-memo-dummy'

/** 메모 최대 글자 수(SOL 거래 메모처럼 짧게). 서버 계약이 정해지면 서버 상한에 맞춘다. */
export const TRANSACTION_MEMO_MAX_LENGTH = 50

/**
 * 거래 한 건에 사장님이 남기는 메모(사용자 결정 2026-12-06: 지금은 더미).
 * 메모는 사장님이 쓴 자유 글이라 개인정보가 들어갈 수 있다: 로그·주소·`postToApp`·오류 보고에 싣지 않는다.
 * 빈 문자열 = 메모 없음.
 */
export const transactionMemoSchema = z.object({
  transactionId: z.string(),
  memo: z.string().max(TRANSACTION_MEMO_MAX_LENGTH),
})
export type TransactionMemo = z.infer<typeof transactionMemoSchema>

// TODO(서버 계약): `GET /api/transactions/:id/memo` → `apiJson(path, transactionMemoSchema, { signal })`.
export function fetchTransactionMemo(transactionId: string, signal?: AbortSignal): Promise<TransactionMemo> {
  if (!isItemId(transactionId)) return Promise.reject(new ApiError({ status: 404, code: 'UNKNOWN' }))
  return dummyResponse(transactionMemoSchema, () => buildTransactionMemo(transactionId), { signal })
}

// TODO(서버 계약): `PUT /api/transactions/:id/memo` 본문 `{ memo }` → 저장된 메모. 지금은 메모리에만 두어 새로고침하면 사라진다.
export function saveTransactionMemo(input: TransactionMemo, signal?: AbortSignal): Promise<TransactionMemo> {
  if (!isItemId(input.transactionId)) return Promise.reject(new ApiError({ status: 404, code: 'UNKNOWN' }))
  return dummyResponse(transactionMemoSchema, () => saveDummyTransactionMemo(input), { signal })
}
