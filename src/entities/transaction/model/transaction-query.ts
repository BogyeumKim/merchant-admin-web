import type { ScopeFilter } from '@/entities/merchant'
import type { CursorPageParams, SortOrder } from '@/shared/api'

import { TRANSACTION_SEARCH_LENGTH, type CardIssuer, type TransactionStatus } from './codes'

/**
 * 거래내역 조회 조건(목록·합계 공용). 서버 `GET /api/transactions`·`/summary`의 쿼리로 바뀐다(`transactionSearchParams`).
 * 날짜 기준은 서버 기본(결제일 또는 취소일)만 쓴다: `dateType`은 보내지 않는다(사용자 결정).
 */
export type TransactionFilters = {
  /** 한국 날짜 키 YYYY-MM-DD, 양 끝 포함(서버 최대 92일, 화면은 3개월까지만 고르게 한다) */
  from: string
  to: string
  /** 고른 범위(총판·대리점·그룹·가맹점). 없으면 계정 전체. */
  scope?: ScopeFilter
  /** 지금 상태 여러 개(하나라도 맞으면, 목록만: 합계 API는 받지 않는다). 비었으면 전체. */
  statuses: readonly TransactionStatus[]
  /** 카드사 하나. 없으면 전체. */
  cardIssuer?: CardIssuer
  /** 결제 금액 범위(원, 양 끝 포함, 목록만: 합계 API는 받지 않는다). 부분 취소도 처음 결제한 금액으로 거른다. */
  minAmount?: number
  maxAmount?: number
  /** 시각 정렬(목록만). 없으면 최신순. */
  sort?: SortOrder
  /** 검색칸 글자. 화면 메모리에만 있고 주소·로그에 남기지 않는다. 규칙보다 짧으면 보내지 않는다(`transactionSearchTerm`). */
  query?: string
}

type QueryParams = Record<string, string | number | undefined>

/**
 * 검색칸 글자 → 서버 `q`. 앞뒤 공백을 빼고 2자보다 짧으면 `undefined`(1자는 서버가 400 `BAD_REQUEST`로 거절한다),
 * 50자를 넘으면 자른다(앞부분 검색이라 잘라도 찾는 범위가 넓어질 뿐 400이 나지 않는다).
 */
export function transactionSearchTerm(query: string | undefined): string | undefined {
  const trimmed = query?.trim() ?? ''
  if (trimmed.length < TRANSACTION_SEARCH_LENGTH.min) return undefined
  return trimmed.slice(0, TRANSACTION_SEARCH_LENGTH.max)
}

/**
 * 목록·합계가 같이 쓰는 조건 쿼리. 값이 없는 항목은 `undefined`라 `toQueryString`이 뺀다.
 * - status: 여러 상태를 쉼표로 이은 한 값(서버는 쉼표·반복 키 둘 다 받는다). 비었으면 보내지 않아 전체.
 * - scopeLevel·scopeId: 둘 다 보내거나 둘 다 뺀다(하나만 보내면 서버가 거절한다).
 */
export function transactionSearchParams(filters: TransactionFilters): QueryParams {
  return {
    from: filters.from,
    to: filters.to,
    status: filters.statuses.length > 0 ? filters.statuses.join(',') : undefined,
    scopeLevel: filters.scope?.level,
    scopeId: filters.scope?.id,
    cardIssuer: filters.cardIssuer,
    q: transactionSearchTerm(filters.query),
  }
}

/**
 * 목록과 같은 조건의 합계를 받을 수 있는지. 합계 API는 상태·금액을 받지 않아(조용히 버린다) 이 조건이 있으면
 * 목록과 다른 합계가 된다.
 */
export const canSummarize = ({ statuses, minAmount, maxAmount }: TransactionFilters): boolean =>
  statuses.length === 0 && minAmount === undefined && maxAmount === undefined

/** 목록 쿼리: 조건 + 금액 + 정렬(기본 최신순이라 `oldest`만 보낸다) + 커서·크기. */
export function transactionListParams(filters: TransactionFilters, page: CursorPageParams): QueryParams {
  return {
    ...transactionSearchParams(filters),
    minAmount: filters.minAmount,
    maxAmount: filters.maxAmount,
    sort: filters.sort === 'oldest' ? 'oldest' : undefined,
    cursor: page.cursor ?? undefined,
    size: page.size,
  }
}
