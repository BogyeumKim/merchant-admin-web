import { z } from 'zod'

import { cursorPageSchema, dummyResponse, type CursorPage, type CursorPageParams } from '@/shared/api'

import { buildNoticeDetail, buildNoticePage } from './notice-dummy'

/** 공지 분류(서버 계약, 소문자). 기존 공지는 `general`, 카드사 무이자 할부 안내는 `installment`. */
export const noticeCategorySchema = z.enum(['general', 'installment'])
export type NoticeCategory = z.infer<typeof noticeCategorySchema>

/**
 * 서버 계약(2026-12-07, 서버 구현 중)과 아직 다른 점: 서버는 `date`·`body`·`image?`를 주고 `important`·`read`는 없으며,
 * 목록은 `hasNext`를 더 주고 없는 공지는 400 `NOTICE_NOT_FOUND`다. 실제 연결할 때(맨 마지막) 이름·모양을 맞춘다.
 */
export const noticeSummarySchema = z.object({
  id: z.string(),
  category: noticeCategorySchema,
  title: z.string(),
  /** 중요 공지: 목록 맨 위에 고정하고 배지를 단다. 서버가 중요 공지를 먼저 정렬해 준다고 가정한다. */
  important: z.boolean(),
  /** ISO 시각 */
  publishedAt: z.string(),
  /** 이 사용자가 읽었는지(서버 기준). 지금은 더미 값이고, 상세를 열면 캐시에서만 읽음으로 바꾼다. */
  read: z.boolean(),
})
export type NoticeSummary = z.infer<typeof noticeSummarySchema>

export const noticePageSchema = cursorPageSchema(noticeSummarySchema)

/**
 * 본문은 서버 형식(plain/markdown/HTML)이 정해지지 않아 **문단 배열(plain text)** 로 받는다.
 * HTML을 그대로 그리지 않는다(dangerouslySetInnerHTML 금지). docs/pending-decisions.md "공지 본문 형식과 이미지".
 */
export const noticeDetailSchema = noticeSummarySchema.omit({ read: true }).extend({
  paragraphs: z.array(z.string()),
})
export type NoticeDetail = z.infer<typeof noticeDetailSchema>

/** 서버: `apiJson(\`/api/notices${toQueryString({ category, cursor, size })}\`(category 없으면 전체), noticePageSchema, { signal })` */
export function fetchNotices(page: CursorPageParams, signal?: AbortSignal): Promise<CursorPage<NoticeSummary>> {
  return dummyResponse(noticePageSchema, () => buildNoticePage(page), { signal })
}

/** 서버: `apiJson(\`/api/notices/${encodeURIComponent(id)}\`, noticeDetailSchema, { signal })`. 없는 id는 404. */
export function fetchNotice(id: string, signal?: AbortSignal): Promise<NoticeDetail> {
  return dummyResponse(noticeDetailSchema, () => buildNoticeDetail(id), { signal })
}
