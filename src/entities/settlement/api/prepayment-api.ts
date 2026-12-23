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
  type SortOrder,
} from '@/shared/api'

import { won } from './settlement-api'

/**
 * 선지급(정산일 전에 먼저 받은 돈) 요청 기록(서버 `/api/prepayments`). 신청은 앱 홈의 신청 카드가 맡고, 웹은 내역만 보여준다.
 * 기록에는 이용료·상환 일정이 없다: 실제로 빠진 금액과 이용료는 정산 상세(`prepaidAmount`·`prepaidFee`)에 있다.
 */
export const PREPAYMENT_STATUSES = ['processing', 'completed', 'failed'] as const
export type PrepaymentStatus = (typeof PREPAYMENT_STATUSES)[number]

/** 목록 조건. 기간은 요청일 기준(양 끝 포함 한국 날짜 키). */
export type PrepaymentFilters = {
  from: string
  to: string
  /** 고른 범위. 없으면 계정 전체. */
  scope?: ScopeFilter
  /** 고른 상태(여러 개 중 하나라도 맞으면). 없거나 비었으면 전체. */
  statuses?: readonly PrepaymentStatus[]
  /** 요청 시각 정렬. 없으면 최신순. */
  sort?: SortOrder
}

const prepaymentItemSchema = z.object({
  id: z.string(),
  merchantId: z.string(),
  merchantName: z.string().optional(),
  requestedAt: z.string(),
  amount: won,
  status: z.enum(PREPAYMENT_STATUSES),
  /** 처리 결과 문구. 실패일 때만 화면에 보인다. */
  resultMessage: z.string().optional(),
})
export type PrepaymentItem = z.infer<typeof prepaymentItemSchema>

const prepaymentPageSchema = cursorPageSchema(prepaymentItemSchema)

const prepaymentParams = ({ from, to, scope, statuses }: PrepaymentFilters) => ({
  from,
  to,
  ...scopeParams(scope),
  status: statuses?.join(','),
})

export function fetchPrepayments(
  filters: PrepaymentFilters,
  { cursor, size }: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<PrepaymentItem>> {
  const sort = filters.sort === 'oldest' ? 'oldest' : undefined
  return apiJson(
    `/api/prepayments${toQueryString({ ...prepaymentParams(filters), sort, cursor, size })}`,
    prepaymentPageSchema,
    { signal },
  )
}

/** 목록과 같은 조건의 건수·요청 금액 합. */
export function fetchPrepaymentSummary(filters: PrepaymentFilters, signal?: AbortSignal): Promise<ListTotal> {
  return apiJson(`/api/prepayments/summary${toQueryString(prepaymentParams(filters))}`, countAmountSchema, { signal })
}
