import { z } from 'zod'

import { ApiError, dummyResponse, type CursorPageParams } from '@/shared/api'
import { LOCAL_DATE_TIME } from '@/shared/lib/format'
import { isItemId } from '@/shared/lib/item-id'

import {
  buildNotificationPage,
  buildUnreadCount,
  markAllNotificationsReadDummy,
  markNotificationReadDummy,
} from './notification-dummy'

/**
 * 알림함 API. 서버 계약 확정(2026-12-06, 사용자 승인). 지금은 더미이고, 서버가 열리면 각 함수의 `dummyResponse(...)` 한 줄을
 * 주석의 `apiJson(...)`으로 바꾸고 `notification-dummy.ts`를 지운다(스키마·타입·화면은 그대로).
 * 보관 기간은 90일(서버가 지난 알림을 주지 않는다). title·body는 서버가 만든 한국어 문장이라 화면은 언어와 상관없이 그대로 보여 준다.
 */

export const NOTIFICATION_CATEGORIES = ['payment', 'settlement', 'notice', 'security'] as const
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number]

/** 서버 보관 기간(일). 목록 맨 아래 안내 문구와 더미 생성 범위가 같은 값을 쓴다. */
export const NOTIFICATION_RETENTION_DAYS = 90

/**
 * 누르면 갈 곳. 서버는 모르는 type을 빼고(target 생략) 보내지만, 앱보다 서버가 먼저 배포돼 웹이 모르는 type이 와도
 * 목록 전체가 실패하지 않게 그 행의 target만 버린다(`catch`, 방어 파싱). 그런 행은 목록에만 보이고 이동하지 않는다.
 */
const notificationTargetSchema = z
  .object({ type: z.enum(['payment', 'settlement', 'notice']), id: z.string().min(1) })
  .optional()
  .catch(undefined)
export type NotificationTarget = NonNullable<z.infer<typeof notificationTargetSchema>>

const notificationSchema = z.object({
  id: z.string(),
  category: z.enum(NOTIFICATION_CATEGORIES),
  title: z.string(),
  body: z.string(),
  /** 오프셋 없는 한국 시각("2026-12-06T09:30:00", Java LocalDateTime). `shared/lib/format`의 `toDate`가 +09:00으로 읽는다. */
  createdAt: z.string().regex(LOCAL_DATE_TIME),
  read: z.boolean(),
  target: notificationTargetSchema,
})
export type Notification = z.infer<typeof notificationSchema>

/**
 * 서버 응답 모양: `{ items, nextCursor?, hasNext }`. 공용 `cursorPageSchema`와 달리 마지막 페이지(`hasNext: false`)에서는
 * `nextCursor`가 아예 빠진다(그래서 nullish). 다음 페이지 여부는 `hasNext`로 본다. totalCount는 없다.
 */
const notificationPageSchema = z.object({
  items: z.array(notificationSchema),
  nextCursor: z.string().nullish(),
  hasNext: z.boolean(),
})
export type NotificationPage = z.infer<typeof notificationPageSchema>

/** 목록 조건. 분류를 고르지 않으면(`undefined`) 전체. */
export type NotificationFilters = { category?: NotificationCategory }

/** 서버: `apiJson(\`/api/notifications${toQueryString({ category, cursor, size })}\`, notificationPageSchema, { signal })` */
export function fetchNotifications(
  filters: NotificationFilters,
  page: CursorPageParams,
  signal?: AbortSignal,
): Promise<NotificationPage> {
  return dummyResponse(notificationPageSchema, () => buildNotificationPage(filters, page), { signal })
}

const unreadCountSchema = z.object({ unreadCount: z.number().int().min(0) })
export type UnreadCount = z.infer<typeof unreadCountSchema>

/** 서버: `apiJson('/api/notifications/unread-count', unreadCountSchema, { signal })` */
export function fetchNotificationUnreadCount(signal?: AbortSignal): Promise<UnreadCount> {
  return dummyResponse(unreadCountSchema, () => buildUnreadCount(), { signal })
}

const markReadSchema = z.object({ read: z.literal(true) })

/**
 * 서버: `apiJson(\`/api/notifications/${encodeURIComponent(id)}/read\`, markReadSchema, { method: 'POST' })`.
 * 없는 알림·다른 사용자의 알림·90일이 지난 알림은 모두 400 `NOTIFICATION_NOT_FOUND`, 입력 오류는 400 `BAD_REQUEST`.
 */
export function markNotificationRead(id: string): Promise<z.infer<typeof markReadSchema>> {
  if (!isItemId(id)) return Promise.reject(new ApiError({ status: 400, code: 'NOTIFICATION_NOT_FOUND' }))
  return dummyResponse(markReadSchema, () => markNotificationReadDummy(id))
}

/** `upToId`: 화면이 불러온 가장 최신 알림 id. 그 뒤에 새로 온(화면이 아직 못 본) 알림은 읽음 처리하지 않는다. */
export type MarkAllReadInput = NotificationFilters & { upToId: string }

const markAllReadSchema = z.object({ updatedCount: z.number().int().min(0) })

/** 서버: `apiJson('/api/notifications/read-all', markAllReadSchema, { method: 'POST', body: { category, upToId } })` */
export function markAllNotificationsRead(input: MarkAllReadInput): Promise<z.infer<typeof markAllReadSchema>> {
  return dummyResponse(markAllReadSchema, () => markAllNotificationsReadDummy(input))
}
