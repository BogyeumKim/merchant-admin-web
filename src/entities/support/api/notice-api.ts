import { z } from 'zod'

import { ApiError, apiJson, toQueryString, type CursorPage, type CursorPageParams } from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'
import { richTextSchema } from '@/shared/lib/rich-text'

/**
 * 공지 API(서버 계약 main 7888f41). 앱 홈의 공지 줄도 같은 서버 id로 이 상세를 연다.
 * - 보이는 공지: 활성 + 게시 기간 안 + 아는 분류. 목록·상세·팝업이 같은 규칙.
 * - 중요 공지·읽음 상태는 계약에 없다(목록은 최신순 하나).
 */

/** 공지 분류(소문자). 기존 공지는 `general`, 카드사 무이자 할부 안내는 `installment`. */
const noticeCategorySchema = z.enum(['general', 'installment'])
export type NoticeCategory = z.infer<typeof noticeCategorySchema>

/** id는 숫자 모양이다. 화면 주소에는 문자열로 쓰므로 숫자로 와도 받자마자 문자열로 맞춘다. */
const noticeIdSchema = z.union([z.string(), z.number().int()]).transform(String)

const noticeSummarySchema = z.object({
  id: noticeIdSchema,
  category: noticeCategorySchema,
  title: z.string(),
  /** 등록일 `YYYY-MM-DD`(게시 시작일이 아님) */
  date: z.string(),
})
export type NoticeSummary = z.infer<typeof noticeSummarySchema>

/**
 * 목록 응답 `{ items, nextCursor?, hasNext }`(마지막 페이지는 nextCursor 없음)을 다른 목록과 같은 `CursorPage`로 바꾼다.
 * 그래서 쿼리 훅·`LoadMoreFooter`는 `nextCursor`만 본다.
 */
const noticePageSchema = z
  .object({ items: z.array(noticeSummarySchema), nextCursor: z.string().optional(), hasNext: z.boolean() })
  .transform(({ items, nextCursor, hasNext }): CursorPage<NoticeSummary> => ({
    items,
    nextCursor: hasNext ? (nextCursor ?? null) : null,
  }))

/**
 * 본문은 서버가 허용 태그만 남긴 트리(`bodyNodes`)로 그린다. 없거나 모르는 모양이면 글자만 있는 `body`(빈 줄로 문단을 나눈다)로
 * 그린다. HTML 문자열은 받지 않는다.
 * `image`는 아직 그리지 않는다: 서버 이미지 주소를 쓰려면 CSP `img-src`를 넓혀야 한다. 화면은 사진이 있다는 것만 글로 알린다.
 */
const noticeDetailSchema = z.object({
  id: noticeIdSchema,
  category: noticeCategorySchema,
  title: z.string(),
  body: z.string(),
  bodyNodes: richTextSchema.optional().catch(undefined),
  image: z.object({ url: z.string(), width: z.number(), height: z.number(), alt: z.string().optional() }).optional(),
  date: z.string(),
})
export type NoticeDetail = z.infer<typeof noticeDetailSchema>

/** 분류로 거른다(없으면 전체). 지금 화면은 거르지 않지만 계약에 있는 조건이라 자리를 둔다. */
export type NoticeFilters = { category?: NoticeCategory }

export function fetchNotices(
  filters: NoticeFilters,
  { cursor, size }: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<NoticeSummary>> {
  return apiJson(`/api/notices${toQueryString({ ...filters, cursor, size })}`, noticePageSchema, { signal })
}

/** 없거나 안 보이는 공지는 400 `NOTICE_NOT_FOUND`. */
export function fetchNotice(id: string, signal?: AbortSignal): Promise<NoticeDetail> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 400, code: 'NOTICE_NOT_FOUND' }))
  return apiJson(`/api/notices/${encodeURIComponent(id)}`, noticeDetailSchema, { signal })
}
