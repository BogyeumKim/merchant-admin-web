import { z } from 'zod'

import { cursorPageSchema, dummyResponse, type CursorPage, type CursorPageParams } from '@/shared/api'

import { buildPrepaymentDetail, buildPrepaymentPage, buildPrepaymentSummary } from './prepayment-dummy'
import { depositAccountSchema } from './settlement-api'

/**
 * 선지급(정산일 전에 먼저 받은 돈) API. 신청은 앱 홈의 신청 카드가 맡고, 웹은 내역만 보여준다.
 * 상환은 이후 정산금에서 차감된다. 서버가 생기면 `dummyResponse` 줄을 `apiJson(...)`으로 바꾸고 dummy 파일을 지운다.
 */

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const won = z.number().int()

/** 신청됨 → 지급완료 → 상환중 → 상환완료 */
export const PREPAYMENT_STATUSES = ['requested', 'paid', 'repaying', 'repaid'] as const
export type PrepaymentStatus = (typeof PREPAYMENT_STATUSES)[number]

/** 목록 필터: 전체 / 진행 중(신청됨·지급완료·상환중) / 상환완료 */
export const PREPAYMENT_FILTER_STATUSES = ['all', 'active', 'repaid'] as const
export type PrepaymentFilterStatus = (typeof PREPAYMENT_FILTER_STATUSES)[number]
export type PrepaymentFilters = { status: PrepaymentFilterStatus }

export const prepaymentItemSchema = z.object({
  id: z.string(),
  requestedDate: dateKeySchema,
  /** 지급일. 신청됨이면 null. */
  paidDate: dateKeySchema.nullable(),
  /** 선지급 금액 */
  amount: won,
  /** 이용료(수수료). 임시로 상환 때 원금과 함께 차감한다고 본다(docs/pending-decisions.md). */
  fee: won,
  /** 갚을 돈 = 선지급 금액 + 이용료 */
  repayTotal: won,
  /** 지금까지 정산금에서 차감된 금액 */
  repaidAmount: won,
  /** 다음 차감 예정일. 다 갚았거나 아직 지급 전이면 null. */
  nextRepayDate: dateKeySchema.nullable(),
  /** 마지막 차감(예정)일. 신청됨이면 null. */
  repayEndDate: dateKeySchema.nullable(),
  status: z.enum(PREPAYMENT_STATUSES),
})
export type PrepaymentItem = z.infer<typeof prepaymentItemSchema>

const prepaymentPageSchema = cursorPageSchema(prepaymentItemSchema)

/** 최근 신청순. */
export function fetchPrepayments(
  filters: PrepaymentFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<PrepaymentItem>> {
  return dummyResponse(prepaymentPageSchema, () => buildPrepaymentPage(filters, page), { signal })
}

export const prepaymentSummarySchema = z.object({
  /** 아직 갚을 돈(지급완료·상환중의 남은 금액 합) */
  outstanding: won,
  /** 가장 가까운 차감 예정일 */
  nextRepayDate: dateKeySchema.nullable(),
  /** 진행 중인 선지급 건수 */
  activeCount: z.number().int().nonnegative(),
})
export type PrepaymentSummary = z.infer<typeof prepaymentSummarySchema>

export function fetchPrepaymentSummary({ signal }: { signal?: AbortSignal } = {}): Promise<PrepaymentSummary> {
  return dummyResponse(prepaymentSummarySchema, buildPrepaymentSummary, { signal })
}

export const prepaymentDetailSchema = prepaymentItemSchema.extend({
  /** 정산금에서 나눠 차감하는 일정. `done`이면 이미 차감됨. */
  repayments: z.array(z.object({ date: dateKeySchema, amount: won, done: z.boolean() })),
  /** 지급받은 계좌(끝 4자리만) */
  account: depositAccountSchema,
})
export type PrepaymentDetail = z.infer<typeof prepaymentDetailSchema>

export function fetchPrepaymentDetail(
  id: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<PrepaymentDetail> {
  return dummyResponse(prepaymentDetailSchema, () => buildPrepaymentDetail(id), { signal })
}
