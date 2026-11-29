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
  z.object({ items: z.array(item), nextCursor: z.string().nullable() })

/** 더미 전용: 이미 필터·정렬된 전체 목록을 커서(여기서는 시작 위치)로 자른다. */
export function paginateDummy<T>(
  rows: readonly T[],
  { cursor, size = DEFAULT_PAGE_SIZE }: CursorPageParams,
): CursorPage<T> {
  const start = cursor === null ? 0 : Number(cursor) || 0
  const end = start + size
  return { items: rows.slice(start, end), nextCursor: end < rows.length ? String(end) : null }
}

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
