import { z } from 'zod'

import { ApiError, dummyResponse, type CursorPage, type CursorPageParams } from '@/shared/api'
import { isItemId } from '@/shared/lib/item-id'

import { buildNoticeDetail, buildNoticePage } from './notice-dummy'

/**
 * 서버 계약(서버 main 7888f41)에 맞춘 모양. 실제 연결은 맨 마지막(함수 몸통 한 줄만 바꾼다).
 * - 보이는 공지: 활성 + 게시 기간 안 + 아는 분류. 목록·상세·팝업이 같은 규칙.
 * - 중요 공지·읽음 상태는 계약에 없다(목록은 최신순 하나).
 */

/** 공지 분류(소문자). 기존 공지는 `general`, 카드사 무이자 할부 안내는 `installment`. */
const noticeCategorySchema = z.enum(['general', 'installment'])
export type NoticeCategory = z.infer<typeof noticeCategorySchema>

/** 실제 id는 숫자다. 화면 주소에는 문자열로 쓰므로 받자마자 문자열로 맞춘다(더미 id는 문자열). */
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
 * 본문 `body`는 plain text(빈 줄로 문단을 나눈다)로 그린다. HTML로 해석하지 않는다(dangerouslySetInnerHTML 금지).
 * `image`는 계약에 있지만 아직 그리지 않는다: 서버 이미지 주소를 쓰려면 CSP `img-src`를 넓혀야 해서 실제 연결 때 함께 정한다.
 */
const noticeDetailSchema = z.object({
  id: noticeIdSchema,
  category: noticeCategorySchema,
  title: z.string(),
  body: z.string(),
  image: z.object({ url: z.string(), width: z.number(), height: z.number(), alt: z.string().optional() }).optional(),
  date: z.string(),
})
export type NoticeDetail = z.infer<typeof noticeDetailSchema>

/** 분류로 거른다(없으면 전체). 지금 화면은 거르지 않지만 계약에 있는 조건이라 자리를 둔다. */
export type NoticeFilters = { category?: NoticeCategory }

/** 서버: `apiJson(\`/api/notices${toQueryString({ ...filters, cursor, size })}\`, noticePageSchema, { signal })`. 잘못된 조건은 400 BAD_REQUEST. */
export function fetchNotices(
  filters: NoticeFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<CursorPage<NoticeSummary>> {
  return dummyResponse(noticePageSchema, () => buildNoticePage(filters, page), { signal })
}

/** 서버: `apiJson(\`/api/notices/${encodeURIComponent(id)}\`, noticeDetailSchema, { signal })`. 없거나 안 보이는 공지는 400 `NOTICE_NOT_FOUND`. */
export function fetchNotice(id: string, signal?: AbortSignal): Promise<NoticeDetail> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 400, code: 'NOTICE_NOT_FOUND' }))
  return dummyResponse(noticeDetailSchema, () => buildNoticeDetail(id), { signal })
}
