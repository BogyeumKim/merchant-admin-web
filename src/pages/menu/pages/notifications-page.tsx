import { useRef, useState } from 'react'
import { Settings24Regular } from '@fluentui/react-icons/headless/svg/settings'

import { openInTab, type TabId } from '@/entities/menu'
import {
  NOTIFICATION_RETENTION_DAYS,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsData,
  type Notification,
  type NotificationTarget,
} from '@/entities/notification'
import { postToApp } from '@/shared/bridge'
import { useT } from '@/shared/i18n'
import { formatRelativeTime } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { alertIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { usePaneNavigate } from '@/shared/ui/list-detail'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { MetaLine } from '@/shared/ui/meta-line'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { Skeleton, SkeletonText } from '@/shared/ui/skeleton'
import { ToolIcon } from '@/shared/ui/tool-icon'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { NotificationCategoryPicker } from '../ui/notification-category-picker'
import { NOTIFICATION_ICON, type NotificationChoice } from '../ui/notification-icon'

/**
 * 알림이 가리키는 화면(탭 + 경로). 공지는 이 탭(전체메뉴) 안에서 열고, 거래·정산 상세는 다른 탭 WebView에 있어
 * 앱에 `nav.openTab`으로 열어 달라고 한다(경로 검증은 `openInTab`이 대상 탭 기준으로 한다). 갈 곳은 여기 한 곳에서 정한다.
 */
function targetOf(target: NotificationTarget | undefined): { tab: TabId; path: string } | null {
  if (!target) return null
  const id = encodeURIComponent(target.id)
  switch (target.type) {
    case 'notice':
      return { tab: 'menu', path: `/menu/notices/${id}` }
    case 'payment':
      return { tab: 'transactions', path: `/transactions/history/${id}` }
    case 'settlement':
      return { tab: 'settlement', path: `/settlement/history/${id}` }
  }
}

/**
 * `/menu/notifications`(앱 홈 종 아이콘이 연다). 머리는 다른 상세 화면과 같은 붙는 바 "알림"이고, 그 아래 첫 줄에
 * 분류 고르기 "전체 ∨"(토스 알림처럼 팝오버)와 [모두 읽음] → "13:07 기준 ↻" → 평평한 최신순 목록.
 * 날짜 묶음 없이 한 카드 목록이다(토스처럼 시각을 줄마다 "51분 전"·"12월 4일"로 쓴다). 보관 기간(90일) 안내가 맨 아래.
 * 분류는 화면 상태(URL·저장소에 두지 않음). 머리 오른쪽 톱니("알림 설정", 토스)는 앱 네이티브 설정 화면을 연다.
 */
export function NotificationsPage() {
  const t = useT()
  const [choice, setChoice] = useState<NotificationChoice>('all')
  const filters = choice === 'all' ? {} : { category: choice }
  const query = useNotificationsData(filters)
  const markRead = useMarkNotificationRead()
  const categoryTrigger = useRef<HTMLButtonElement>(null)
  const markAllRead = useMarkAllNotificationsRead({
    // 성공하면 [모두 읽음]이 사라져 포커스가 문서 맨 앞으로 떨어진다. 같은 줄의 분류 고르기로 옮긴다.
    onSuccess: () => categoryTrigger.current?.focus(),
  })
  const paneNavigate = usePaneNavigate()

  const notifications = query.data?.pages.flatMap((page) => page.items) ?? []
  const newest = notifications[0]
  const hasUnread = notifications.some((item) => !item.read)
  const retention = t('notification.retention', { count: NOTIFICATION_RETENTION_DAYS })

  const select = (notification: Notification) => {
    const destination = targetOf(notification.target)
    if (destination !== null && !tryAcquireNavigation()) return
    if (!notification.read) markRead.mutate(notification.id)
    if (destination === null) return
    if (destination.tab === 'menu') paneNavigate(destination.path)
    else openInTab(destination.tab, destination.path)
  }

  return (
    <Page>
      <PageHeader
        backTo="/menu"
        title={t('menu.notifications')}
        trailing={
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('notification.settings')}
            onClick={() => {
              if (tryAcquireNavigation()) postToApp('nav.openNative', { screen: 'settings' })
            }}
          >
            <ToolIcon icon={Settings24Regular} />
          </Button>
        }
      />
      <PageContent>
        {/*
          분류 고르기와 [모두 읽음] 한 줄. 최소 높이 44: [모두 읽음]이 나타나거나 사라져도 줄 높이가 같다(아래 목록이 들썩이지 않게).
          자리가 모자라면(큰 글씨·영어) [모두 읽음]이 다음 줄로 내려간다.
        */}
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
          <NotificationCategoryPicker ref={categoryTrigger} value={choice} onChange={setChoice} />
          {hasUnread && newest && (
            <Button
              variant="ghost"
              size="sm"
              className="-mr-3"
              disabled={markAllRead.isPending}
              onClick={() => markAllRead.mutate({ ...filters, upToId: newest.id })}
            >
              {t('notification.markAllRead')}
            </Button>
          )}
        </div>
        <RefreshStatus
          className="-mt-5 px-1"
          updatedAt={query.dataUpdatedAt}
          refreshing={query.isFetching && !query.isFetchingNextPage}
          failed={query.isFetchNextPageError ? null : query.error}
          onRefresh={() => void query.refetch()}
        />
        {/* [모두 읽음] 실패: 목록이 그대로라 알 길이 없으므로 목록 위에 알린다. 다시 누르면(`isError`가 풀리면) 사라진다. */}
        {markAllRead.isError && (
          <Notice tone="danger" role="alert">
            {t('notification.markAllReadFailed')}
          </Notice>
        )}
        {query.isPending ? (
          <NotificationsSkeleton />
        ) : query.isError && notifications.length === 0 ? (
          <UnavailableRows />
        ) : notifications.length === 0 ? (
          <Card padding="none">
            <EmptyState icon={alertIcon} title={t(`notification.empty.${choice}`)} description={retention} />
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
              pageCount={query.data?.pages.length}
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
 * 한 줄(토스 알림): [범주 아이콘] "결제 · 51분 전" / 굵은 제목 / 본문. 안 읽은 줄은 아주 옅은 면(`UNREAD_ROW_CLASS`) + 보조 줄 앞 빨간 점
 * (상태 표시라 브랜드 빨강. 색만으로 알리지 않게 점 모양도 함께), 스크린리더는 "읽지 않음". 점을 오른쪽 끝에 두지 않는 까닭: 큰 글씨에서 글자 칸을 빼앗는다.
 * 시각은 목록을 받아 온 때(`now`) 기준이라 렌더마다 바뀌지 않는다. 갈 곳이 있는 줄만 화살표를 단다.
 * 큰 글씨: 보조 줄 토큰("15시간 전")은 꺾지 않고 토큰 단위로만 내린다. 좁은 행(`ListRow`의 `row-narrow` 기준, 아이콘이 숨는 지점)에서는
 * 오른쪽 화살표도 숨겨 본문이 그 폭을 쓴다(알림 줄은 본문이 길어 화살표 칸만큼 낱말마다 꺾였다). 줄 전체가 누르는 영역이라 동작은 같다.
 */
/**
 * 안 읽은 줄의 면: 토스처럼 겨우 알아볼 만큼만 브랜드색을 깐다(라이트 3%, 다크 4.5%: 어두운 카드 위에서 비슷한 정도로 보이게).
 * 진한 연빨강 면(`bg-action-surface`)은 카드처럼 튀어 줄마다 무게가 생겼다. 누르는 동안·hover는 원래 행 면이 덮는다.
 * 안 읽음은 이 면이 아니라 점 + "읽지 않음"이 알린다(면은 보조).
 */
const UNREAD_ROW_CLASS = 'bg-primary/[0.03] dark:bg-primary/[0.045]'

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
  const unread = !notification.read

  return (
    <ListRow
      icon={NOTIFICATION_ICON[notification.category]}
      overline={
        // 큰 글씨·영어에서 분류·시각이 두 줄이 되면 점은 첫 줄 가운데에 둔다(두 줄 사이에 뜨지 않게): 점 칸 높이 = 글자 한 줄.
        <span className="flex items-start gap-1.5">
          {unread && (
            <>
              <span aria-hidden className="flex h-text-line shrink-0 items-center">
                <span className="size-2 rounded-full bg-primary" />
              </span>
              <span className="sr-only">{t('notification.unread')}, </span>
            </>
          )}
          <MetaLine
            className="min-w-0"
            items={[
              <span key="category">{t(`notification.category.${notification.category}`)}</span>,
              <time key="time" dateTime={notification.createdAt} className="whitespace-nowrap">
                {formatRelativeTime(notification.createdAt, now, locale)}
              </time>,
            ]}
          />
        </span>
      }
      title={notification.title}
      description={<span className="text-base text-foreground">{notification.body}</span>}
      chevron={targetOf(notification.target) !== null}
      onClick={onSelect}
      className={cn('row-narrow:[&>[data-slot=tool-icon]]:hidden', unread && UNREAD_ROW_CLASS)}
    />
  )
}

const PLACEHOLDER_ROWS = [0, 1, 2, 3, 4]

/**
 * 첫 로딩: 알림 줄과 같은 `ListRow`(아이콘 · 위 보조 줄 sm · 제목 base · 본문 base 두 줄)에 자리표시를 채운다.
 * 행 여백·큰 글씨의 좁은 행 배치가 실제 줄과 같아 목록이 와도 자리가 흔들리지 않는다.
 */
function NotificationsSkeleton() {
  const t = useT()
  return (
    <div role="status" aria-busy>
      <span className="sr-only">{t('common.loading')}</span>
      <Card aria-hidden padding="none">
        <RowList>
          {PLACEHOLDER_ROWS.map((row) => (
            <li key={row}>
              <ListRow
                leading={<Skeleton className="size-10" />}
                overline={<SkeletonText size="sm" className="w-24" />}
                title={<SkeletonText className="w-40" />}
                description={
                  // 알림 본문은 문장이라 폰 폭에서 대개 두 줄이다.
                  <>
                    <SkeletonText className="w-full" />
                    <SkeletonText className="w-2/3" />
                  </>
                }
              />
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
            {/* 알림 아이콘 타일(`IconBadge`, 둥근 사각 반경 12)과 같은 꼴. */}
            <span aria-hidden className="size-10 shrink-0 rounded-md bg-muted" />
            <ValueUnavailable className="text-base font-semibold text-muted-foreground" />
          </li>
        ))}
      </RowList>
    </Card>
  )
}
