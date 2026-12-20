import { z } from 'zod'

import type { ScopeFilter } from '@/entities/merchant'
import {
  ApiError,
  cursorPageWithTotalSchema,
  dummyResponse,
  type CursorPageParams,
  type CursorPageWithTotal,
  type SortOrder,
} from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

import {
  buildDepositReport,
  buildSettlementCalendar,
  buildSettlementDetail,
  buildSettlementHolds,
  buildSettlementPage,
  buildVatReport,
} from './settlement-dummy'

/**
 * 정산(입금) API. 서버 계약 전이라 몸통은 `dummyResponse` 한 줄이다.
 * 서버가 생기면 각 함수의 그 줄을 `apiJson(\`/api/settlements...${toQueryString(...)}\`, schema, { signal })`로 바꾸고
 * `settlement-dummy.ts`를 지운다. 날짜는 모두 한국 날짜 키(YYYY-MM-DD), 금액은 원 단위 정수.
 */

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const monthKeySchema = z.string().regex(/^\d{4}-\d{2}$/)
const won = z.number().int()

/** 입금예정(오늘 입금 포함) / 입금완료 / 보류. 중간 상태(이체 중)는 두지 않는다(docs/references.md 7절). */
export const SETTLEMENT_STATUSES = ['scheduled', 'paid', 'held'] as const
export type SettlementStatus = (typeof SETTLEMENT_STATUSES)[number]

/**
 * 보류 사유(docs/references.md 6절). 서버 코드가 정해지면 맞춘다(docs/pending-decisions.md).
 * `accountError`(입금 계좌 오류로 입금 실패)와 `garnishment`(채권 압류·가압류)는 미입금·지급보류 내역과 함께 더했다.
 */
export const HOLD_REASONS = [
  'limitExceeded',
  'insuranceExpired',
  'cardReviewPending',
  'accountError',
  'garnishment',
] as const
export type HoldReason = (typeof HOLD_REASONS)[number]

export const PAYMENT_METHODS = ['card', 'easyPay', 'transfer'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

/**
 * 입금 계좌. 계좌번호는 끝 4자리만 받는다(전체 번호를 웹에 내리지 않는다).
 * 은행은 코드로 받고 이름은 화면 언어로 붙인다(`shared/lib/bank.ts`).
 */
export const depositAccountSchema = z.object({ bankCode: z.string(), last4: z.string().regex(/^\d{4}$/) })
export type DepositAccount = z.infer<typeof depositAccountSchema>

// ---- 보류 ----

/**
 * 보류된 입금(기간과 상관없이 아직 풀리지 않은 것). 목록 맨 위 경고 배너가 쓴다.
 * 범위를 고르면 그 범위 안 가맹점의 보류만 준다(목록과 같은 범위).
 */
const settlementHoldsSchema = z.object({
  holds: z.array(
    z.object({
      id: z.string(),
      merchantName: z.string(),
      depositDate: dateKeySchema,
      amount: won,
      reason: z.enum(HOLD_REASONS),
    }),
  ),
})
export type SettlementHolds = z.infer<typeof settlementHoldsSchema>

/** 서버가 생기면 `apiJson(\`/api/settlements/holds${toQueryString({ scopeLevel, scopeId })}\`, ...)`로 바꾼다. */
export function fetchSettlementHolds(scope: ScopeFilter | undefined, signal?: AbortSignal): Promise<SettlementHolds> {
  return dummyResponse(settlementHoldsSchema, () => buildSettlementHolds(scope), { signal })
}

// ---- 목록 ----

/**
 * 목록 조건. 기간은 입금일 기준(양 끝 포함 한국 날짜 키). 범위·상태·금액은 거래 목록과 같은 공용 필터 틀에서 온다.
 * 매출일 기준 조회는 공용 틀로 옮기며 뺐다(docs/pending-decisions.md 25번).
 */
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

const settlementItemSchema = z.object({
  id: z.string(),
  merchantId: z.string(),
  merchantName: z.string(),
  depositDate: dateKeySchema,
  salesFrom: dateKeySchema,
  salesTo: dateKeySchema,
  amount: won,
  status: z.enum(SETTLEMENT_STATUSES),
  holdReason: z.enum(HOLD_REASONS).nullable(),
})
export type SettlementItem = z.infer<typeof settlementItemSchema>

/** `total`: count = 건수, amount = 입금액 합(입금예정·보류 포함), canceledCount = 0. */
const settlementPageSchema = cursorPageWithTotalSchema(settlementItemSchema)

/**
 * 기본은 최근 입금일 순(앞으로 들어올 돈이 맨 위), `sort: 'oldest'`면 오래된 입금일부터. 서버가 생기면
 * `apiJson(\`/api/settlements${toQueryString({ from, to, scopeLevel: scope?.level, scopeId: scope?.id, status, minAmount,
 * maxAmount, sort, cursor, size })}\`, ...)`로 바꾼다.
 */
export function fetchSettlements(
  filters: SettlementFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPageWithTotal<SettlementItem>> {
  return dummyResponse(settlementPageSchema, () => buildSettlementPage(filters, page), { signal })
}

// ---- 상세 ----

const breakdownSchema = z.object({ amount: won, count: z.number().int().nonnegative() })

const settlementDetailSchema = settlementItemSchema.extend({
  /** 매출 합계(결제 완료 금액) */
  grossSales: won,
  /** 취소 금액(양수) */
  cancelAmount: won,
  /** PG 수수료(부가세 제외, 양수) */
  fee: won,
  /** 수수료 부가세(양수) */
  feeVat: won,
  /** 조정·상계. 차감이면 음수. 입금액 = 매출 - 취소 - 수수료 - 수수료 부가세 + 조정 */
  adjustment: won,
  transactionCount: z.number().int().nonnegative(),
  byMethod: z.array(breakdownSchema.extend({ method: z.enum(PAYMENT_METHODS) })),
  byCardIssuer: z.array(breakdownSchema.extend({ issuer: z.string() })),
  account: depositAccountSchema,
})
export type SettlementDetail = z.infer<typeof settlementDetailSchema>

export function fetchSettlementDetail(
  id: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<SettlementDetail> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 404, code: 'UNKNOWN' }))
  return dummyResponse(settlementDetailSchema, () => buildSettlementDetail(id), { signal })
}

// ---- 입금 리포트 ----

export const DEPOSIT_REPORT_KINDS = ['scheduled', 'completed'] as const
export type DepositReportKind = (typeof DEPOSIT_REPORT_KINDS)[number]

export type DepositReportParams = { month: string; kind: DepositReportKind }

const depositReportSchema = z.object({
  month: monthKeySchema,
  kind: z.enum(DEPOSIT_REPORT_KINDS),
  total: won,
  /** 예정은 가까운 날짜순, 완료는 최근순. */
  days: z.array(
    z.object({
      date: dateKeySchema,
      amount: won,
      /** 그날 입금에 포함된 결제 건수 */
      transactionCount: z.number().int().nonnegative(),
      /** 예정 중 보류된 입금이 있는지 */
      held: z.boolean(),
      /** 그날 입금이 한 건이면 그 정산 id(상세로 이동). */
      settlementId: z.string().nullable(),
    }),
  ),
})
export type DepositReport = z.infer<typeof depositReportSchema>

/** 한 달치라 페이지를 나누지 않는다(평일 최대 23행). */
export function fetchDepositReport(params: DepositReportParams, signal?: AbortSignal): Promise<DepositReport> {
  return dummyResponse(depositReportSchema, () => buildDepositReport(params), { signal })
}

// ---- 정산 달력 ----

/** 한 달 달력. 범위는 목록과 같은 메모리 store 값(없으면 계정 전체). */
export type SettlementCalendarParams = { month: string; scope?: ScopeFilter }

/** 입금 상태별 금액(원). 입금예정은 오늘 입금 포함. */
const calendarAmountsSchema = z.object({ paid: won, scheduled: won, held: won })
export type SettlementCalendarAmounts = z.infer<typeof calendarAmountsSchema>

const settlementCalendarSchema = z.object({
  month: monthKeySchema,
  /** 달 합계(입금일 기준). */
  totals: calendarAmountsSchema,
  /** 입금이 있는 날만, 날짜순. `count`는 그날 입금 건수(가맹점별 정산 건). */
  days: z.array(calendarAmountsSchema.extend({ date: dateKeySchema, count: z.number().int().nonnegative() })),
  /**
   * 범위 안 입금 예정 중 가장 늦은 입금일(달과 상관없다, 없으면 null). 화면이 "◀ 12월 ▶"를 어느 달까지 열지 정한다:
   * 월말에 다음 달 초 입금 예정이 있으면 다음 달까지 연다. 정산 주기·영업일·공휴일은 서버가 판단한다(웹은 계산하지 않음).
   * 서버 필드 후보(서버 계약 전).
   */
  scheduledUntil: dateKeySchema.nullable(),
})
export type SettlementCalendar = z.infer<typeof settlementCalendarSchema>

/**
 * 한 달치라 페이지를 나누지 않는다(평일 최대 23칸). 그날 내역은 목록 API(`fetchSettlements`, from = to = 그날)를 쓴다.
 * 서버가 생기면 `apiJson(\`/api/settlements/calendar${toQueryString({ month, scopeLevel, scopeId })}\`, ...)`로 바꾼다.
 */
export function fetchSettlementCalendar(
  params: SettlementCalendarParams,
  signal?: AbortSignal,
): Promise<SettlementCalendar> {
  return dummyResponse(settlementCalendarSchema, () => buildSettlementCalendar(params), { signal })
}

// ---- 부가세 신고 자료 ----

/**
 * 신고 기간: 연도 + 1기(1~6월) / 2기(7~12월). 예정·확정(분기) 단위는 docs/pending-decisions.md에서 정한다.
 * 부가세는 사업자 단위로 신고하므로 여러 곳 계정은 가맹점(mid) 하나를 골라 부른다(`scope.level === 'mid'`). 1곳 계정은 생략.
 * 서버 계약 후보: `GET /api/settlements/vat-report?year=&half=&scope=mid:<값>`(다른 API와 같은 범위 파라미터·검증 규칙).
 * 사업자 단위 조회로 확정되면 `businessId=`(사업자 목록에서 고름)로 바뀐다(도메인 확인 대기, docs/pending-decisions.md).
 */
export type VatReportParams = { year: number; half: 1 | 2; scope?: ScopeFilter }

export const VAT_METHODS = ['card', 'cashReceipt', 'other'] as const
export type VatMethod = (typeof VAT_METHODS)[number]

const vatAmountSchema = z.object({ total: won, supply: won, vat: won })
export type VatAmount = z.infer<typeof vatAmountSchema>

const vatReportSchema = z.object({
  year: z.number().int(),
  half: z.union([z.literal(1), z.literal(2)]),
  /** 결제수단별 합계(카드 = 신용 + 체크, 기타 = 계좌이체·간편결제 등) */
  byMethod: z.array(vatAmountSchema.extend({ method: z.enum(VAT_METHODS) })),
  total: vatAmountSchema,
  /**
   * 반기의 달들, 월별 합계(부가세 포함). 진행 중인 반기는 이번 달까지 담는다(앞으로 올 달은 없음).
   * 서버는 지난달까지만 담기를 제안했다(사용자 확인 대기). 지금 더미는 이번 달까지다.
   */
  months: z.array(z.object({ month: monthKeySchema, total: won, supply: won, vat: won })),
})
export type VatReport = z.infer<typeof vatReportSchema>

export function fetchVatReport(params: VatReportParams, signal?: AbortSignal): Promise<VatReport> {
  return dummyResponse(vatReportSchema, () => buildVatReport(params), { signal })
}
