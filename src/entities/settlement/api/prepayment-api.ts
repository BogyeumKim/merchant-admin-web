import { z } from 'zod'

import type { ScopeFilter } from '@/entities/merchant'
import {
  ApiError,
  cursorPageWithTotalSchema,
  dummyResponse,
  type CursorPageParams,
  type CursorPageWithTotal,
} from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

import { buildPrepaymentDetail, buildPrepaymentPage } from './prepayment-dummy'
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

/** 목록 조건. 기간은 신청일 기준(양 끝 포함 한국 날짜 키). 범위·상태·금액은 공용 필터 틀에서 온다. */
export type PrepaymentFilters = {
  from: string
  to: string
  /** 고른 범위. 없으면 계정 전체. */
  scope?: ScopeFilter
  /** 고른 상태(여러 개 중 하나라도 맞으면). 없거나 비었으면 전체. */
  statuses?: readonly PrepaymentStatus[]
  /** 선지급 금액 범위(원, 양 끝 포함) */
  minAmount?: number
  maxAmount?: number
}

const prepaymentItemSchema = z.object({
  id: z.string(),
  merchantId: z.string(),
  merchantName: z.string(),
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

/** `total`: count = 건수, amount = 선지급 금액 합, canceledCount = 0. */
const prepaymentPageSchema = cursorPageWithTotalSchema(prepaymentItemSchema)

/** 최근 신청순. 서버가 생기면 `apiJson(\`/api/prepayments${toQueryString({ ...filters, cursor, size })}\`, ...)`. */
export function fetchPrepayments(
  filters: PrepaymentFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPageWithTotal<PrepaymentItem>> {
  return dummyResponse(prepaymentPageSchema, () => buildPrepaymentPage(filters, page), { signal })
}

const prepaymentDetailSchema = prepaymentItemSchema.extend({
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
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 404, code: 'UNKNOWN' }))
  return dummyResponse(prepaymentDetailSchema, () => buildPrepaymentDetail(id), { signal })
}
