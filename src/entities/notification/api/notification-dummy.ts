import {
  ApiError,
  createSeededRandom,
  dummyNowMs,
  paginateDummy,
  type CursorPageParams,
  type SeededRandom,
} from '@/shared/api'
import { todayKey } from '@/shared/lib/date'

import {
  NOTIFICATION_RETENTION_DAYS,
  type MarkAllReadInput,
  type NotificationCategory,
  type NotificationFilters,
} from './notification-api'

/**
 * 화면 확인용 가짜 알림(서버 계약 모양 그대로). 상호·금액은 누가 봐도 가짜, 실명·전화번호·카드번호는 넣지 않는다.
 * 읽음 상태는 메모리(`readIds`)에만 바꾼다: 새로고침하면 처음 값으로 돌아간다.
 */

const STORES = ['테스트상점 1호점', '테스트상점 2호점', '예시가게 본점'] as const
/** 공지 더미(`entities/support`의 notice-dummy)가 만드는 id 범위. 공지 알림이 실제 공지 상세로 이동되게 한다. */
const NOTICE_ID_MAX = 34
const HOUR_MS = 3_600_000

type DummyNotification = {
  id: string
  category: NotificationCategory
  title: string
  body: string
  createdAt: string
  read: boolean
  /** 서버 계약 밖의 type도 섞는다(모르는 type은 스키마가 버리는지 확인용). */
  target?: { type: string; id: string }
}

/** epoch ms → 오프셋 없는 한국 시각 문자열(서버 LocalDateTime 모양). */
const toKstLocalDateTime = (ms: number) => new Date(ms + 9 * HOUR_MS).toISOString().slice(0, 19)

const won = (amount: number) => `${amount.toLocaleString('ko-KR')}원`

function buildContent(
  category: NotificationCategory,
  index: number,
  random: SeededRandom,
): Pick<DummyNotification, 'title' | 'body' | 'target'> {
  const store = random.pick(STORES)
  switch (category) {
    case 'payment': {
      const amount = random.int(1, 120) * 1000
      if (random.chance(0.2)) {
        return {
          title: '결제가 취소됐어요',
          body: `${store} 결제 ${won(amount)}이 취소됐어요.`,
          target: { type: 'payment', id: `tx-${index}` },
        }
      }
      return {
        title: '결제가 승인됐어요',
        body: `${store} 결제 ${won(amount)}이 승인됐어요.`,
        target: { type: 'payment', id: `tx-${index}` },
      }
    }
    case 'settlement': {
      const amount = random.int(10, 400) * 10_000
      if (random.chance(0.25)) {
        return {
          title: '정산이 보류됐어요',
          body: `${store} 정산금 ${won(amount)}이 보류됐어요. 정산 탭에서 이유를 확인해 주세요.`,
          target: { type: 'settlement', id: `settle-${index}` },
        }
      }
      return {
        title: '정산금이 입금됐어요',
        body: `${store} 정산금 ${won(amount)}이 등록된 계좌로 입금됐어요.`,
        target: { type: 'settlement', id: `settle-${index}` },
      }
    }
    case 'notice':
      return {
        title: '새 공지가 올라왔어요',
        body: '[예시] 화면 확인용 공지예요. 눌러서 내용을 확인해 보세요.',
        target: { type: 'notice', id: `notice-${random.int(1, NOTICE_ID_MAX)}` },
      }
    case 'security':
      return random.chance(0.5)
        ? {
            title: '새 기기에서 로그인했어요',
            body: '본인이 아니라면 앱 설정에서 비밀번호를 바꿔 주세요. (예시 알림)',
          }
        : {
            title: '비밀번호를 바꾼 지 90일이 지났어요',
            body: '안전을 위해 앱 설정에서 비밀번호를 바꿔 주세요. (예시 알림)',
          }
  }
}

let cache: { today: string; rows: DummyNotification[] } | null = null
const readIds = new Set<string>()

/** 최신순 전체 목록. "지금"(더미 기준 오늘 9시)에서 보관 기간(90일) 안쪽으로만 만든다. */
function allNotifications(): DummyNotification[] {
  const today = todayKey()
  if (cache?.today === today) return cache.rows
  const random = createSeededRandom(20261206)
  const now = dummyNowMs(today)
  const oldest = now - (NOTIFICATION_RETENTION_DAYS - 1) * 24 * HOUR_MS
  const rows: DummyNotification[] = []
  let at = now - 51 * 60_000
  for (let index = 1; at > oldest; index += 1) {
    const roll = random.next()
    const category: NotificationCategory =
      roll < 0.45 ? 'payment' : roll < 0.7 ? 'settlement' : roll < 0.85 ? 'notice' : 'security'
    const content = buildContent(category, index, random)
    rows.push({
      id: `ntf-${index}`,
      category,
      createdAt: toKstLocalDateTime(at),
      // 최근 몇 건만 안 읽음, 그 뒤로는 드문드문.
      read: index > 3 && random.chance(0.9),
      ...content,
      // 서버가 나중에 늘린 type을 흉내 낸 행: 목록엔 보이고 이동하지 않아야 한다.
      ...(index === 9 ? { target: { type: 'coupon', id: 'coupon-1' } } : {}),
    })
    at -= random.int(2, 40) * HOUR_MS + random.int(0, 59) * 60_000
  }
  cache = { today, rows }
  return rows
}

const withRead = (row: DummyNotification): DummyNotification => (readIds.has(row.id) ? { ...row, read: true } : row)

const inCategory = (category: NotificationCategory | undefined) => (row: DummyNotification) =>
  category === undefined || row.category === category

export function buildNotificationPage({ category }: NotificationFilters, page: CursorPageParams) {
  const { items, nextCursor } = paginateDummy(allNotifications().filter(inCategory(category)).map(withRead), page)
  // 서버처럼 마지막 페이지에서는 nextCursor를 아예 뺀다.
  return nextCursor === null ? { items, hasNext: false } : { items, nextCursor, hasNext: true }
}

export function buildUnreadCount() {
  return { unreadCount: allNotifications().filter((row) => !withRead(row).read).length }
}

const notFound = () => new ApiError({ status: 400, code: 'NOTIFICATION_NOT_FOUND' })

export function markNotificationReadDummy(id: string) {
  if (!allNotifications().some((row) => row.id === id)) throw notFound()
  readIds.add(id)
  return { read: true }
}

/** `upToId`와 그보다 오래된 알림(목록이 최신순이라 그 뒤쪽) 중 분류가 맞는 안 읽은 것을 읽음으로 바꾼다. */
export function markAllNotificationsReadDummy({ category, upToId }: MarkAllReadInput) {
  const rows = allNotifications()
  const start = rows.findIndex((row) => row.id === upToId)
  if (start === -1) throw notFound()
  const targets = rows
    .slice(start)
    .filter(inCategory(category))
    .filter((row) => !withRead(row).read)
  for (const row of targets) readIds.add(row.id)
  return { updatedCount: targets.length }
}
