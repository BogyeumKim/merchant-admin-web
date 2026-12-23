import { z } from 'zod'

import { scopeParams, type ScopeFilter } from '@/entities/merchant'
import {
  apiJson,
  countAmountSchema,
  cursorPageSchema,
  toQueryString,
  type CursorPage,
  type CursorPageParams,
  type ListTotal,
} from '@/shared/api'

import { dateKeySchema, won } from './settlement-api'

/** 지급보류 API(서버 `/api/settlements/holds`). 보류는 정산 한 건의 상태가 아니라 가맹점에 따로 걸리는 기록이다. */

/** 보류 중 / 해제됨(기록은 남는다) */
export const HOLD_STATUSES = ['held', 'released'] as const
export type HoldStatus = (typeof HOLD_STATUSES)[number]

export const HOLD_REASONS = ['general', 'manual', 'closedBusiness', 'contract', 'receivable'] as const

/** 기간 조건이 없다: 오래전에 걸려 아직 풀리지 않은 보류가 기간에 걸려 빠지면 안 된다. */
export type HoldFilters = { status: HoldStatus; scope?: ScopeFilter }

const holdSchema = z.object({
  id: z.string(),
  /** 사업자·그룹 단위로 걸린 보류는 가맹점이 없다. */
  merchantId: z.string().optional(),
  merchantName: z.string().optional(),
  /** 새 사유가 생겨도 목록 전체가 실패하지 않게 모르는 값은 일반 사유로 본다. */
  reason: z.enum(HOLD_REASONS).catch('general'),
  /** 남은 보류 금액. 음수면 다음 입금에서 빼는 금액이다. 입금 전액을 보류했으면 없다. */
  amount: won.optional(),
  status: z.enum(HOLD_STATUSES),
  /** 보류한 날 */
  setDate: dateKeySchema,
  /** 해제한 날(해제된 것만) */
  releaseDate: dateKeySchema.optional(),
})
export type SettlementHold = z.infer<typeof holdSchema>

const holdPageSchema = cursorPageSchema(holdSchema)

const holdParams = ({ status, scope }: HoldFilters) => ({ status, ...scopeParams(scope) })

/** 최근 보류한 순. */
export function fetchSettlementHolds(
  filters: HoldFilters,
  { cursor, size }: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<SettlementHold>> {
  return apiJson(`/api/settlements/holds${toQueryString({ ...holdParams(filters), cursor, size })}`, holdPageSchema, {
    signal,
  })
}

export function fetchSettlementHoldSummary(filters: HoldFilters, signal?: AbortSignal): Promise<ListTotal> {
  return apiJson(`/api/settlements/holds/summary${toQueryString(holdParams(filters))}`, countAmountSchema, { signal })
}
