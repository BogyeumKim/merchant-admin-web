import { z } from 'zod'

import { ApiError, apiJson } from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

import { CARD_ISSUERS, PAY_TYPES, TRANSACTION_STATUSES } from '../model/codes'

import { cardLast4Schema } from './transaction-api'

/** 가린 값만 받는다(가운데가 `*`). 서버가 실수로 원문을 보내면 그 줄만 버린다. */
const maskedSchema = z.string().regex(/\*/).optional().catch(undefined)
const won = z.number().int()

/**
 * 거래 한 건의 웹 영수증(매출전표). 서버는 값이 없는 항목을 뺀다(비사업자는 사업자번호 없음).
 * 공급가액·부가세·봉사료는 원결제 금액의 나눔이고 합이 맞을 때만 온다. 없으면 화면에서 계산해 채우지 않는다.
 */
const transactionReceiptSchema = z.object({
  transactionId: z.string(),
  status: z.enum(TRANSACTION_STATUSES),
  merchantName: z.string().optional(),
  maskedBusinessNumber: maskedSchema,
  maskedRepresentative: maskedSchema,
  approvedAt: z.string().optional(),
  lastCanceledAt: z.string().optional(),
  approvalNo: z.string().optional(),
  payType: z.enum(PAY_TYPES).optional().catch(undefined),
  /** 이름은 거래 상세와 같게 키로 붙인다(`cardIssuerText`). `issuerName`은 "우리"처럼 짧은 서버 이름. */
  cardIssuer: z.enum(CARD_ISSUERS).optional().catch(undefined),
  issuerName: z.string().optional(),
  maskedCardNo: cardLast4Schema,
  easyPayProviderName: z.string().optional(),
  installmentMonths: z.number().int().min(0).optional(),
  productName: z.string().optional(),
  /** 원결제 금액. 취소돼도 바뀌지 않는다. */
  amount: won,
  canceledAmount: won,
  supplyAmount: won.optional(),
  vatAmount: won.optional(),
  serviceAmount: won.optional(),
})
export type TransactionReceipt = z.infer<typeof transactionReceiptSchema>

/** `GET /api/transactions/{transactionId}/receipt`. 없거나 볼 수 없는 거래는 거래 상세와 같은 400 `TRANSACTION_NOT_FOUND`. */
export function fetchTransactionReceipt(id: string, signal?: AbortSignal): Promise<TransactionReceipt> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 400, code: 'TRANSACTION_NOT_FOUND' }))
  return apiJson(`/api/transactions/${encodeURIComponent(id)}/receipt`, transactionReceiptSchema, { signal })
}
