import { z } from 'zod'

import { ApiError, dummyResponse } from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

import { PAYMENT_METHODS, TRANSACTION_STATUSES } from '../model/codes'

import { buildTransactionReceipt } from './transaction-receipt-dummy'

/** 가린 값만 받는다(가운데가 `*`). 서버가 실수로 원문을 보내면 검증에서 막는다. */
const maskedSchema = z.string().regex(/\*/, 'value must be masked')

/**
 * 거래 한 건의 웹 영수증(매출전표). 가맹점 사업자 정보는 화면에 보여 줄 가린 값만 받는다.
 * 금액은 원 단위 정수, 시각은 ISO 문자열.
 */
const transactionReceiptSchema = z.object({
  transactionId: z.string(),
  merchantName: z.string(),
  /** 사업자등록번호(가린 값, 예: "000-00-*****") */
  maskedBusinessNumber: maskedSchema,
  /** 대표자 이름(가린 값, 예: "테*트") */
  maskedRepresentative: maskedSchema,
  approvedAt: z.string(),
  approvalNumber: z.string(),
  method: z.enum(PAYMENT_METHODS),
  /** 카드사·간편결제사 이름. 없으면 결제수단 이름을 쓴다. */
  issuer: z.string().nullable(),
  maskedCardNumber: z.string().nullable(),
  installmentMonths: z.number().int().min(0),
  supplyAmount: z.number().int(),
  vatAmount: z.number().int(),
  amount: z.number().int(),
  status: z.enum(TRANSACTION_STATUSES),
})
export type TransactionReceipt = z.infer<typeof transactionReceiptSchema>

/**
 * `GET /api/transactions/:id/receipt` 자리. 없으면 404.
 * TODO(서버 계약): 서버가 생기면 `apiJson(\`/api/transactions/${encodeURIComponent(id)}/receipt\`, transactionReceiptSchema, { signal })`.
 */
export function fetchTransactionReceipt(id: string, signal?: AbortSignal): Promise<TransactionReceipt> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 404, code: 'UNKNOWN' }))
  return dummyResponse(transactionReceiptSchema, () => buildTransactionReceipt(id), { signal })
}
