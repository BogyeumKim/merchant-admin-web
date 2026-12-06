export const NOTIFICATION_QUERY_KEYS = {
  all: ['notifications'] as const,
  /** 목록. 실제 키는 `[...list, filters]`(분류마다 따로 캐시). 읽음 처리는 이 앞부분으로 모든 분류를 함께 고친다. */
  list: ['notifications', 'list'] as const,
  unreadCount: ['notifications', 'unread-count'] as const,
}
