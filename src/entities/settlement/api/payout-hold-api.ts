import { z } from 'zod'

import type { ScopeFilter } from '@/entities/merchant'
import { cursorPageWithTotalSchema, dummyResponse, type CursorPageParams, type CursorPageWithTotal } from '@/shared/api'

import { buildPayoutHoldPage } from './payout-hold-dummy'
import { HOLD_REASONS } from './settlement-api'

/**
 * 미입금·지급보류 내역 API. 서버 계약 전이라 몸통은 `dummyResponse` 한 줄이다.
 * 서버가 생기면 그 줄을 `apiJson(\`/api/settlements/payout-holds${toQueryString({ from, to, scopeLevel, scopeId,
 * status, minAmount, maxAmount, cursor, size })}\`, schema, { signal })`로 바꾸고 `payout-hold-dummy.ts`를 지운다.
 */

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

/**
 * 지급보류(사유가 풀릴 때까지 입금을 멈춤) / 미입금(입금을 시도했지만 계좌 오류 등으로 들어가지 않음) / 해제(풀려서 입금됨).
 * 해제된 건도 남겨 둔다: 언제 무슨 이유로 멈췄다 들어왔는지 정산 대사에 필요하다.
 */
export const PAYOUT_HOLD_STATUSES = ['held', 'unpaid', 'released'] as const
export type PayoutHoldStatus = (typeof PAYOUT_HOLD_STATUSES)[number]

export type PayoutHoldFilters = {
  /** 원래 입금 예정일 기준(양 끝 포함 한국 날짜 키). */
  from: string
  to: string
  scope?: ScopeFilter
  /** 고른 상태(여러 개 중 하나라도 맞으면). 없거나 비었으면 전체. */
  statuses?: readonly PayoutHoldStatus[]
  /** 입금액 범위(원, 양 끝 포함) */
  minAmount?: number
  maxAmount?: number
}

const payoutHoldItemSchema = z.object({
  id: z.string(),
  /** 멈춘 정산(상세 화면 `/settlement/history/:id`). */
  settlementId: z.string(),
  merchantId: z.string(),
  merchantName: z.string(),
  /** 원래 입금 예정일 */
  depositDate: dateKeySchema,
  amount: z.number().int(),
  status: z.enum(PAYOUT_HOLD_STATUSES),
  reason: z.enum(HOLD_REASONS),
  /** 보류·미입금이면 해제(입금) 예정일, 해제면 실제 입금일. 정해지지 않았으면 `null`(압류·계좌 확인 대기). */
  releaseDate: dateKeySchema.nullable(),
})
export type PayoutHoldItem = z.infer<typeof payoutHoldItemSchema>

/** `total`: count = 건수, amount = 입금액 합(조건 전체), canceledCount = 0. */
const payoutHoldPageSchema = cursorPageWithTotalSchema(payoutHoldItemSchema)

/** 원래 입금 예정일 최근순. */
export function fetchPayoutHolds(
  filters: PayoutHoldFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPageWithTotal<PayoutHoldItem>> {
  return dummyResponse(payoutHoldPageSchema, () => buildPayoutHoldPage(filters, page), { signal })
}
