/** 알림함(전체메뉴 탭 `/menu/notifications`). 서버 계약 확정, 지금은 더미 API. */
export {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_RETENTION_DAYS,
  type Notification,
  type NotificationCategory,
  type NotificationTarget,
} from './api/notification-api'
export { useMarkAllNotificationsRead } from './mutations/use-mark-all-notifications-read'
export { useMarkNotificationRead } from './mutations/use-mark-notification-read'
export { NOTIFICATION_QUERY_KEYS } from './queries/query-keys'
export { useNotificationUnreadCountData } from './queries/use-notification-unread-count-data'
export { useNotificationsData } from './queries/use-notifications-data'
