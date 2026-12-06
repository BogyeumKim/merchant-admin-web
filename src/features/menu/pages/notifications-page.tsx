import { useState } from 'react'
import { BellOff } from 'lucide-react'

import {
  NOTIFICATION_RETENTION_DAYS,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsData,
  type Notification,
  type NotificationTarget,
} from '@/entities/notification'
import { useT } from '@/shared/i18n'
import { formatRelativeTime } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { usePaneNavigate } from '@/shared/ui/list-detail'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { Skeleton } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { NotificationCategoryPicker } from '../ui/notification-category-picker'
import { NOTIFICATION_LOOK, type NotificationChoice } from '../ui/notification-look'

/**
 * 알림이 가리키는 같은 탭(전체메뉴) 화면. 거래·정산 상세는 다른 탭 WebView에 있고 그리로 보내는 브리지가 없어
 * 이동하지 않는다(누르면 읽음 처리만). 브리지가 생기면 여기 한 곳에서 갈 곳을 더한다.
 */
function targetPath(target: NotificationTarget | undefined): string | null {
  return target?.type === 'notice' ? `/menu/notices/${encodeURIComponent(target.id)}` : null
}

/**
 * `/menu/notifications`(앱 홈 종 아이콘이 연다). 토스 알림: 큰 제목 "알림 ∨"(팝오버로 분류) → "13:07 기준 ↻" → 평평한 최신순 목록.
 * 날짜 묶음 없이 한 카드 목록이다(토스처럼 시각을 줄마다 "51분 전"·"12월 4일"로 쓴다). 보관 기간(90일) 안내가 맨 아래.
 * 분류는 화면 상태(URL·저장소에 두지 않음). "알림 설정"은 두지 않는다: 앱 네이티브 설정에 있고 웹에서 여는 브리지가 없다.
 */
export function NotificationsPage() {
  const t = useT()
  const [choice, setChoice] = useState<NotificationChoice>('all')
  const filters = choice === 'all' ? {} : { category: choice }
  const query = useNotificationsData(filters)
  const markRead = useMarkNotificationRead()
  const markAllRead = useMarkAllNotificationsRead()
  const paneNavigate = usePaneNavigate()

  const notifications = query.data?.pages.flatMap((page) => page.items) ?? []
  const newest = notifications[0]
  const hasUnread = notifications.some((item) => !item.read)
  const retention = t('notification.retention', { count: NOTIFICATION_RETENTION_DAYS })

  const select = (notification: Notification) => {
    const path = targetPath(notification.target)
    if (path !== null && !tryAcquireNavigation()) return
    if (!notification.read) markRead.mutate(notification.id)
    if (path !== null) paneNavigate(path)
  }

  return (
    <Page>
      <PageHeader
        largeTitle
        backTo="/menu"
        title={<NotificationCategoryPicker value={choice} onChange={setChoice} />}
        trailing={
          hasUnread &&
          newest && (
            <Button
              variant="ghost"
              size="sm"
              disabled={markAllRead.isPending}
              onClick={() => markAllRead.mutate({ ...filters, upToId: newest.id })}
            >
              {t('notification.markAllRead')}
            </Button>
          )
        }
      />
      <PageContent className="pt-0">
        <RefreshStatus
          className="-mt-2 px-1"
          updatedAt={query.dataUpdatedAt}
          refreshing={query.isFetching && !query.isFetchingNextPage}
          failed={query.isError && !query.isFetchNextPageError}
          onRefresh={() => void query.refetch()}
        />
        {query.isPending ? (
          <NotificationsSkeleton />
        ) : query.isError && notifications.length === 0 ? (
          <UnavailableRows />
        ) : notifications.length === 0 ? (
          <Card padding="none">
            <EmptyState icon={BellOff} title={t(`notification.empty.${choice}`)} description={retention} />
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {/* 안 읽은 줄의 면이 카드 모서리까지 닿게 위아래 여백 없는 카드(목록 카드의 py-2를 두면 맨 위·아래에 흰 띠가 남는다). */}
            <Card padding="none">
              <RowList>
                {notifications.map((notification) => (
                  <li key={notification.id}>
                    <NotificationRow
                      notification={notification}
                      now={query.dataUpdatedAt}
                      onSelect={() => select(notification)}
                    />
                  </li>
                ))}
              </RowList>
            </Card>
            <LoadMoreFooter
              hasNextPage={query.hasNextPage}
              isFetchingNextPage={query.isFetchingNextPage}
              isFetchNextPageError={query.isFetchNextPageError}
              onLoadMore={() => void query.fetchNextPage()}
              endLabel={retention}
              skeletonIcon
            />
          </div>
        )}
      </PageContent>
    </Page>
  )
}

/**
 * 한 줄(토스 알림): [범주 아이콘] "결제 · 51분 전" / 굵은 제목 / 본문. 안 읽은 줄은 연빨강 면 + 보조 줄 앞 점(색만으로 알리지 않게
 * 모양도 함께), 스크린리더는 "읽지 않음". 점을 오른쪽 끝에 두지 않는 까닭: 큰 글씨에서 글자 칸을 빼앗는다.
 * 시각은 목록을 받아 온 때(`now`) 기준이라 렌더마다 바뀌지 않는다. 갈 곳이 있는 줄만 화살표를 단다.
 */
function NotificationRow({
  notification,
  now,
  onSelect,
}: {
  notification: Notification
  now: number
  onSelect: () => void
}) {
  const t = useT()
  const locale = useLocale()
  const look = NOTIFICATION_LOOK[notification.category]
  const unread = !notification.read

  return (
    <ListRow
      icon={look.icon}
      iconTone={look.tone}
      overline={
        <span className="flex items-center gap-1.5">
          {unread && (
            <>
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-primary" />
              <span className="sr-only">{t('notification.unread')}, </span>
            </>
          )}
          <MetaLine
            className="min-w-0"
            items={[
              t(`notification.category.${notification.category}`),
              <time key="time" dateTime={notification.createdAt}>
                {formatRelativeTime(notification.createdAt, now, locale)}
              </time>,
            ]}
          />
        </span>
      }
      title={notification.title}
      description={<span className="text-base break-keep text-foreground">{notification.body}</span>}
      chevron={targetPath(notification.target) !== null}
      onClick={onSelect}
      className={cn(unread && 'bg-action-surface')}
    />
  )
}

const PLACEHOLDER_ROWS = [0, 1, 2, 3, 4]

/** 첫 로딩: 알림 줄과 같은 모양(아이콘 · 보조 줄 · 제목 · 본문)이라 목록이 와도 자리가 흔들리지 않는다. */
function NotificationsSkeleton() {
  const t = useT()
  return (
    <div role="status" aria-busy>
      <span className="sr-only">{t('common.loading')}</span>
      <Card padding="none">
        <RowList>
          {PLACEHOLDER_ROWS.map((row) => (
            <li key={row} className="flex items-center gap-4 px-6 py-4">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3.5 w-1/3" />
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-4 w-full" />
              </div>
            </li>
          ))}
        </RowList>
      </Card>
    </div>
  )
}

/** 첫 목록을 못 불러왔을 때: 배치는 그대로 두고 줄 모양에 "-"만 채운다(실패 알림·다시 불러오기는 위 `RefreshStatus`). */
function UnavailableRows() {
  return (
    <Card padding="none">
      <RowList>
        {PLACEHOLDER_ROWS.slice(0, 3).map((row) => (
          <li key={row} className="flex min-h-18 items-center gap-4 px-6 py-4">
            <span aria-hidden className="size-10 shrink-0 rounded-full bg-muted" />
            <ValueUnavailable className="text-base font-semibold text-muted-foreground" />
          </li>
        ))}
      </RowList>
    </Card>
  )
}
