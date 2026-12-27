import { z } from 'zod'

import { scopeParams, type ScopeFilter } from '@/entities/merchant'
import { cardFields, PAY_TYPES } from '@/entities/transaction'
import {
  ApiError,
  apiJson,
  countAmountSchema,
  cursorPageSchema,
  dummyResponse,
  toQueryString,
  type CursorPage,
  type CursorPageParams,
  type ListTotal,
  type SortOrder,
} from '@/shared/api'
import { isInApp } from '@/shared/bridge'
import { isItemId } from '@/shared/lib/item-id'

import { buildSettlementCalendar } from './settlement-dummy'

/**
 * 정산(입금) API(서버 `/api/settlements/**`). 날짜는 모두 한국 날짜 키(YYYY-MM-DD), 금액은 원 단위 정수.
 * 서버는 값이 없는 항목을 빼고 보낸다. 취소만 있는 날은 입금액·수수료가 음수일 수 있다.
 * 부가세 신고 자료만 아직 더미다.
 */

export const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const monthKeySchema = z.string().regex(/^\d{4}-\d{2}$/)
export const won = z.number().int()
const count = z.number().int().nonnegative()

/**
 * 입금일로 나눈 상태: 예정(오늘 입금 포함) / 정산 완료(입금일 지남). 실제 이체 결과는 서버에 없으므로
 * 화면은 "입금 완료"라고 단정하지 않는다. 지급보류는 정산과 따로 있는 목록이다(`settlement-hold-api`).
 */
export const SETTLEMENT_STATUSES = ['scheduled', 'settled'] as const
export type SettlementStatus = (typeof SETTLEMENT_STATUSES)[number]

export const PAYMENT_METHODS = ['card', 'easyPay', 'transfer', 'virtualAccount', 'phone', 'billing', 'other'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

/** 입금 계좌. 계좌번호는 끝 4자리만 받는다(전체 번호를 웹에 내리지 않는다). 은행 이름은 화면이 붙인다(`shared/lib/bank.ts`). */
export const depositAccountSchema = z.object({ bankCode: z.string(), last4: z.string().regex(/^\d{4}$/) })
export type DepositAccount = z.infer<typeof depositAccountSchema>

// ---- 목록 ----

/** 목록 조건. 기간은 입금일 기준(양 끝 포함 한국 날짜 키). */
export type SettlementFilters = {
  from: string
  to: string
  /** 고른 범위(총판·대리점·그룹·가맹점). 없으면 계정 전체. */
  scope?: ScopeFilter
  /** 고른 상태(여러 개 중 하나라도 맞으면). 없거나 비었으면 전체. */
  statuses?: readonly SettlementStatus[]
  /** 입금액 범위(원, 양 끝 포함) */
  minAmount?: number
  maxAmount?: number
  /** 입금일 정렬. 없으면 최신순(앞으로 들어올 돈이 맨 위). */
  sort?: SortOrder
}

/** 입금액 = 매출 − 취소 − 수수료 − 수수료 부가세 − 선지급 금액 − 선지급 이용료 − 기타 차감 */
const settlementItemSchema = z.object({
  id: z.string(),
  merchantId: z.string(),
  merchantName: z.string().optional(),
  depositDate: dateKeySchema,
  salesFrom: dateKeySchema,
  salesTo: dateKeySchema,
  amount: won,
  status: z.enum(SETTLEMENT_STATUSES),
  /** 매출 합계 */
  grossSales: won,
  /** 취소 금액(양수) */
  cancelAmount: won,
  /** PG 수수료(부가세 제외). 취소만 있는 날은 돌려받아 음수다. */
  fee: won,
  feeVat: won,
  /** 먼저 받아 이번 입금에서 빠진 선지급 금액과 그 이용료. 없으면 0. */
  prepaidAmount: won.default(0),
  prepaidFee: won.default(0),
  /** 위 항목으로 설명되지 않는 차액이 있을 때만 온다(양수 = 더 빠진 금액). */
  otherDeduction: won.default(0),
})
export type SettlementItem = z.infer<typeof settlementItemSchema>

const settlementPageSchema = cursorPageSchema(settlementItemSchema)

const settlementParams = ({ from, to, scope, statuses, minAmount, maxAmount }: SettlementFilters) => ({
  from,
  to,
  ...scopeParams(scope),
  status: statuses?.join(','),
  minAmount,
  maxAmount,
})

/** `GET /api/settlements`: 최근 입금일 순(`sort: 'oldest'`면 오래된 순). */
export function fetchSettlements(
  filters: SettlementFilters,
  { cursor, size }: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<SettlementItem>> {
  const sort = filters.sort === 'oldest' ? 'oldest' : undefined
  return apiJson(
    `/api/settlements${toQueryString({ ...settlementParams(filters), sort, cursor, size })}`,
    settlementPageSchema,
    { signal },
  )
}

/** `GET /api/settlements/summary`: 목록과 같은 조건의 건수·입금액 합. */
export function fetchSettlementSummary(filters: SettlementFilters, signal?: AbortSignal): Promise<ListTotal> {
  return apiJson(`/api/settlements/summary${toQueryString(settlementParams(filters))}`, countAmountSchema, { signal })
}

// ---- 상세 ----

const breakdownSchema = z.object({ amount: won, count })

const settlementDetailSchema = settlementItemSchema.extend({
  transactionCount: count,
  byMethod: z.array(breakdownSchema.extend({ method: z.enum(PAYMENT_METHODS).catch('other') })).default([]),
  byCardIssuer: z.array(breakdownSchema.extend({ issuer: z.string(), cardIssuer: cardFields.cardIssuer })).default([]),
  account: depositAccountSchema.optional(),
})
export type SettlementDetail = z.infer<typeof settlementDetailSchema>

export function fetchSettlementDetail(id: string, signal?: AbortSignal): Promise<SettlementDetail> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 400, code: 'SETTLEMENT_NOT_FOUND' }))
  return apiJson(`/api/settlements/${encodeURIComponent(id)}`, settlementDetailSchema, { signal })
}

/** 정산에 든 거래 한 줄. 취소는 금액이 모두 음수다. */
const settlementTransactionSchema = z.object({
  transactionId: z.string(),
  type: z.enum(['approval', 'cancel']),
  transactedAt: z.string(),
  /** 거래 금액 */
  amount: won,
  /** 수수료를 뺀 입금액 */
  depositAmount: won,
  payType: z.enum(PAY_TYPES).optional().catch(undefined),
  ...cardFields,
})
export type SettlementTransaction = z.infer<typeof settlementTransactionSchema>

const settlementTransactionPageSchema = cursorPageSchema(settlementTransactionSchema)

/** 최근 거래 순. */
export function fetchSettlementTransactions(
  id: string,
  { cursor, size }: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<SettlementTransaction>> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 400, code: 'SETTLEMENT_NOT_FOUND' }))
  return apiJson(
    `/api/settlements/${encodeURIComponent(id)}/transactions${toQueryString({ cursor, size })}`,
    settlementTransactionPageSchema,
    { signal },
  )
}

// ---- 정산 달력 ----

/** 한 달 달력. 범위는 목록과 같은 메모리 store 값(없으면 계정 전체). */
export type SettlementCalendarParams = { month: string; scope?: ScopeFilter }

const settlementCalendarSchema = z.object({
  month: monthKeySchema,
  /** 달 합계(입금일 기준). */
  totals: z.object({ settled: won, scheduled: won }),
  /** 입금이 있는 날만, 날짜순. `count`는 그날 정산 건수(가맹점별). */
  days: z.array(z.object({ date: dateKeySchema, status: z.enum(SETTLEMENT_STATUSES), amount: won, count })),
  /**
   * 범위 안 입금 예정 중 가장 늦은 입금일(달과 상관없다, 없으면 빠진다). 화면이 "◀ 12월 ▶"를 어느 달까지 열지 정한다.
   * 정산 주기·영업일·공휴일은 서버가 판단한다(웹은 계산하지 않음).
   */
  scheduledUntil: dateKeySchema.optional(),
  /** 며칠 거래까지 정산에 들었는지. 정산은 새벽에 전날 거래까지 만들어 오늘 거래는 아직 없다. */
  salesThrough: dateKeySchema.optional(),
})
export type SettlementCalendar = z.infer<typeof settlementCalendarSchema>

/** 한 달치라 페이지를 나누지 않는다. 그날 내역은 목록 API(`fetchSettlements`)를 쓴다. */
export function fetchSettlementCalendar(
  { month, scope }: SettlementCalendarParams,
  signal?: AbortSignal,
): Promise<SettlementCalendar> {
  // 앱 밖 개발 브라우저의 가짜 토큰은 서버가 401로 끊어 모든 탭이 빈 화면이 된다(`fetchAccountScope`와 같은 이유, 운영 빌드에서는 빠진다).
  if (import.meta.env.DEV && !isInApp()) {
    return dummyResponse(settlementCalendarSchema, () => buildSettlementCalendar(month), { signal })
  }
  return apiJson(
    `/api/settlements/calendar${toQueryString({ month, ...scopeParams(scope) })}`,
    settlementCalendarSchema,
    { signal },
  )
}

// ---- 부가세 신고 자료 ----

/** 신고 기간: 연도 + 1기(1~6월) / 2기(7~12월). 가맹점 하나의 자료라 `merchantId`가 늘 필요하다. */
export type VatReportParams = { merchantId: string; year: number; half: 1 | 2 }

/** 결제수단(카드 = 정기결제 포함). 거래가 있는 것만 온다. */
export const VAT_METHODS = ['card', 'easyPay', 'other'] as const
export type VatMethod = (typeof VAT_METHODS)[number]

/** 승인은 승인한 달에 더하고 취소는 취소한 달에 빼서 음수일 수 있다. 합계 = 공급가액 + 부가세 + 봉사료. */
const vatAmountSchema = z.object({
  total: won,
  supply: won,
  vat: won,
  service: won,
  approvedCount: z.number().int().nonnegative(),
  canceledCount: z.number().int().nonnegative(),
  /** 저장된 세금 값을 그대로 쓸 수 없어 서버가 계산한 거래가 섞였다(부분 취소 등). */
  estimated: z.boolean(),
})
export type VatAmount = z.infer<typeof vatAmountSchema>

const vatReportSchema = z.object({
  /** 자료에 든 마지막 날(지난달 말일 또는 반기 끝). 아직 끝난 달이 없으면 없다. */
  through: dateKeySchema.optional(),
  byMethod: z.array(vatAmountSchema.extend({ method: z.enum(VAT_METHODS) })),
  total: vatAmountSchema,
  /** 끝난 달만(거래 없는 달은 0). 이번 달은 없다. */
  months: z.array(vatAmountSchema.extend({ month: monthKeySchema })),
})
export type VatReport = z.infer<typeof vatReportSchema>

/** 볼 수 없거나 없는 가맹점은 400 `MERCHANT_NOT_FOUND`. */
export function fetchVatReport(params: VatReportParams, signal?: AbortSignal): Promise<VatReport> {
  return apiJson(`/api/reports/vat${toQueryString(params)}`, vatReportSchema, { signal })
}
