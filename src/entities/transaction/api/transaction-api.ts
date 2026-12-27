import { z } from 'zod'

import { ApiError, apiJson, toQueryString, type CursorPage, type CursorPageParams } from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

import { CARD_ISSUERS, PAY_TYPES, TRANSACTION_EVENT_TYPES, TRANSACTION_STATUSES } from '../model/codes'
import { transactionListParams, transactionSearchParams, type TransactionFilters } from '../model/transaction-query'

/**
 * 서버 거래내역 API(같은 출처 `/api/transactions/**`). 결제 한 건이 한 줄이고 상태는 지금 상태다.
 * 서버는 값이 없는 항목을 빼고 보내므로 꼭 있는 값(id·상태·금액·시각·가맹점 id) 밖은 모두 선택 값으로 받는다.
 * 화면에 쓰지 않는 값(카드사 코드·카드 종류 원값·마스킹 구매자 정보)은 스키마에 두지 않는다: zod가 모르는 키를 버려
 * 화면·캐시에 남지 않는다.
 */

/** 원 단위 정수 */
const won = z.number().int()

/**
 * 카드 끝 4자리만 받는다. 다른 모양(더 긴 번호 등)이 오면 목록 전체를 실패시키지 않고 그 값만 버린다:
 * 카드번호가 화면에 더 드러나지 않게 하는 쪽이 안전하다.
 */
export const cardLast4Schema = z
  .string()
  .regex(/^\d{4}$/)
  .optional()
  .catch(undefined)

/** 거래·실패·정산에 든 거래가 같은 이름으로 주는 카드·간편결제·상품 값. 모르면 없다. */
export const cardFields = {
  cardIssuer: z.enum(CARD_ISSUERS).optional().catch(undefined),
  cardIssuerName: z.string().optional(),
  maskedCardNo: cardLast4Schema,
  /** 간편결제 회사 이름 "카카오페이"(실패 거래에는 오지 않는다). 등록 카드로 냈으면 카드사와 함께 온다. 카드사 값으로 회사를 짐작하지 않는다. */
  easyPayProviderName: z.string().optional(),
  /** 상품명이 등록된 단말기 번호일 뿐이면 서버가 뺀다. */
  productName: z.string().optional(),
  terminalNo: z.string().optional(),
}

const transactionSchema = z.object({
  transactionId: z.string(),
  status: z.enum(TRANSACTION_STATUSES),
  /** 결제 금액 */
  amount: won,
  /** 지금까지 취소된 금액(취소가 없으면 0) */
  canceledAmount: won,
  /** 남은 금액(결제 − 취소) */
  remainingAmount: won,
  /** 마지막 상태 시각(완료면 결제, 취소·부분취소면 마지막 취소). 목록 정렬·날짜 묶음·행 시각 기준. ISO(+09:00) */
  transactedAt: z.string(),
  approvedAt: z.string(),
  lastCanceledAt: z.string().optional(),
  merchantId: z.string(),
  merchantName: z.string().optional(),
  /** 모르는 유형이 와도 행은 보이게 값만 버린다(행은 유형 글자·아이콘 없이 그린다). */
  payType: z.enum(PAY_TYPES).optional().catch(undefined),
  approvalNo: z.string().optional(),
  /** 0 = 일시불 */
  installmentMonths: z.number().int().min(0).optional(),
  ...cardFields,
})
export type Transaction = z.infer<typeof transactionSchema>

/**
 * 목록 응답 `{ items, nextCursor? }`. 마지막 페이지는 `nextCursor`가 없다(웹의 커서 모양 `null`로 맞춘다).
 * 페이지가 `size`보다 짧거나 드물게 비어 있어도 `nextCursor`가 있으면 더 있다(목록 틀이 이어 부른다).
 */
const transactionPageSchema = z.object({
  items: z.array(transactionSchema),
  nextCursor: z
    .string()
    .nullish()
    .transform((cursor) => cursor ?? null),
})

/** `GET /api/transactions`: 조건(`transactionListParams`)에 맞는 거래를 마지막 상태 시각 순으로. */
export function fetchTransactions(
  filters: TransactionFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<Transaction>> {
  return apiJson(`/api/transactions${toQueryString(transactionListParams(filters, page))}`, transactionPageSchema, {
    signal,
  })
}

/**
 * 기간 합계(사건 기준): 승인은 승인 시각, 취소는 취소 시각으로 기간에 든 것을 센다.
 * `netAmount` = 이 기간 승인 금액 − 이 기간 취소 금액. 목록 행(결제 한 건의 지금 상태)의 합과는 다를 수 있다.
 */
const transactionSummarySchema = z.object({
  approvedCount: z.number().int().min(0),
  approvedAmount: won,
  canceledCount: z.number().int().min(0),
  canceledAmount: won,
  netAmount: won,
})
export type TransactionSummary = z.infer<typeof transactionSummarySchema>

/** `GET /api/transactions/summary`: 목록과 같은 조건(정렬·커서 없음). */
export function fetchTransactionSummary(
  filters: TransactionFilters,
  signal?: AbortSignal,
): Promise<TransactionSummary> {
  return apiJson(
    `/api/transactions/summary${toQueryString(transactionSearchParams(filters))}`,
    transactionSummarySchema,
    { signal },
  )
}

/** 결제·취소 이력 한 줄(오래된 것부터). 취소 금액도 양수로 온다. */
const transactionEventSchema = z.object({
  type: z.enum(TRANSACTION_EVENT_TYPES),
  at: z.string(),
  amount: won,
})
export type TransactionEvent = z.infer<typeof transactionEventSchema>

/**
 * 거래 상세: 목록 한 줄 + 주문번호·이력. 서버가 주는 마스킹 구매자 이름·전화번호는 받지 않는다
 * (화면에 쓰지 않는 개인정보라 스키마에 없어 버려진다).
 */
const transactionDetailSchema = transactionSchema.extend({
  orderNo: z.string().optional(),
  events: z.array(transactionEventSchema).default([]),
})
export type TransactionDetail = z.infer<typeof transactionDetailSchema>

/**
 * `GET /api/transactions/{transactionId}`. 없거나 볼 수 없는 거래는 400 `TRANSACTION_NOT_FOUND`.
 * id는 주소에서 오므로 경로에 넣기 전에 모양(`isItemId`)을 본다: 틀리면 요청하지 않고 서버와 같은 "없음" 오류로 끝낸다.
 */
export function fetchTransaction(id: string, signal?: AbortSignal): Promise<TransactionDetail> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 400, code: 'TRANSACTION_NOT_FOUND' }))
  return apiJson(`/api/transactions/${encodeURIComponent(id)}`, transactionDetailSchema, { signal })
}
