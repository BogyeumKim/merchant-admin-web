import { z } from 'zod'

/**
 * 목록 API 규칙: 커서 페이지네이션. 응답 `{ items, nextCursor }`, 다음 요청은 `?cursor=<nextCursor>&size=<n>`.
 * 마지막 페이지는 `nextCursor: null`. 커서는 서버가 정하는 불투명한 문자열이라 웹은 해석하지 않는다.
 * (오프셋/페이지 번호를 쓰지 않는 이유: 스크롤 중 새 거래가 들어와도 항목이 겹치거나 빠지지 않는다.)
 */
export const DEFAULT_PAGE_SIZE = 20

export type CursorPageParams = {
  /** 첫 페이지는 `null`. */
  cursor: string | null
  size?: number
}

export type CursorPage<T> = { items: T[]; nextCursor: string | null }

export const cursorPageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    // 서버는 값이 없는 항목을 빼고 보내므로 마지막 페이지에는 `nextCursor`가 없다.
    nextCursor: z
      .string()
      .nullish()
      .transform((cursor) => cursor ?? null),
  })

/**
 * 조회 조건 전체 기준 요약(받은 페이지만이 아님). 목록 화면 위 합계 카드가 쓴다. 서버는 페이지마다 같은 값을 준다.
 * - count: 조건에 맞는 전체 건수
 * - amount: 목록 종류가 정한 합계(거래내역은 취소를 뺀 순합계). 합계가 뜻이 없는 목록은 화면이 건수만 보여 준다.
 * - canceledCount: 합계에서 빼거나 따로 알릴 취소 건수(없는 목록은 0)
 */
export const listTotalSchema = z.object({
  count: z.number().int().min(0),
  amount: z.number().int(),
  canceledCount: z.number().int().min(0),
})
export type ListTotal = z.infer<typeof listTotalSchema>

/** 합계를 따로 주는 서버 API(`/summary`)의 `{ count, amount }`. 취소를 나누지 않는 목록이라 취소 건수는 0이다. */
export const countAmountSchema = listTotalSchema
  .pick({ count: true, amount: true })
  .transform((total): ListTotal => ({ ...total, canceledCount: 0 }))

/** 커서 페이지 + 요약(`{ items, nextCursor, total }`). */
export const cursorPageWithTotalSchema = <T extends z.ZodType>(item: T) =>
  cursorPageSchema(item).extend({ total: listTotalSchema })
export type CursorPageWithTotal<T> = CursorPage<T> & { total: ListTotal }

/** 더미 전용: 이미 필터·정렬된 전체 목록을 커서(여기서는 시작 위치)로 자른다. */
export function paginateDummy<T>(
  rows: readonly T[],
  { cursor, size = DEFAULT_PAGE_SIZE }: CursorPageParams,
): CursorPage<T> {
  const start = cursor === null ? 0 : Number(cursor) || 0
  const end = start + size
  return { items: rows.slice(start, end), nextCursor: end < rows.length ? String(end) : null }
}

/**
 * 목록 정렬(시각 기준). 서버 목록 API의 `sort` 값과 같다. 기본은 최신순이라 주소·요청에서는 `oldest`만 보낸다.
 */
export const SORT_ORDERS = ['latest', 'oldest'] as const
export type SortOrder = (typeof SORT_ORDERS)[number]

/** 더미 전용: 최신순으로 만든 목록을 정렬 값에 맞춘다(원본은 그대로 둔다). */
export const sortDummy = <T>(rows: readonly T[], sort: SortOrder | undefined): readonly T[] =>
  sort === 'oldest' ? rows.toReversed() : rows

/**
 * 더미 전용 검색: 검색어(앞뒤 공백 제거, 대소문자·띄어쓰기 무시)가 필드 하나에라도 들어 있으면 맞다.
 * 서버가 생기면 서버가 같은 규칙으로 찾는다(검색어는 요청 본문·쿼리로만 보내고 로그에 남기지 않는다).
 */
export function matchesDummyQuery(query: string | undefined, fields: readonly (string | null)[]): boolean {
  const normalize = (value: string) => value.replaceAll(/\s+/g, '').toLowerCase()
  const needle = normalize(query ?? '')
  if (needle === '') return true
  return fields.some((field) => field !== null && normalize(field).includes(needle))
}

/** 더미 전용 여러 값 조건(상태 여러 개 등): 고른 값이 없으면 전체, 있으면 그중 하나와 같아야 맞다. */
export const matchesDummyAny = <T>(picked: readonly T[] | undefined, value: T): boolean =>
  picked === undefined || picked.length === 0 || picked.includes(value)

type QueryValue = string | number | boolean | null | undefined

/** `{ from: '2026-11-01', status: undefined }` → `?from=2026-11-01`. 빈 값은 뺀다. 값이 없으면 빈 문자열. */
export function toQueryString(params: Record<string, QueryValue | readonly string[]>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) for (const entry of value as readonly string[]) search.append(key, entry)
    else search.append(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}
