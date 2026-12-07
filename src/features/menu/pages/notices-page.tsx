import { Megaphone } from 'lucide-react'

import { useNoticesData, type NoticeSummary } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { formatDateLabel } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

/** `/menu/notices`: 중요 공지를 맨 위에 고정(서버 정렬), 읽지 않은 글에 점. 무한 스크롤. */
export function NoticesPage() {
  const t = useT()
  const query = useNoticesData()

  const notices = query.data?.pages.flatMap((page) => page.items) ?? []

  return (
    <Page>
      <PageHeader title={t('menu.notices')} backTo="/menu" />
      <PageContent>
        {query.isPending ? (
          <ListSkeleton icon={false} />
        ) : query.isError && notices.length === 0 ? (
          // 못 불러와도 목록 자리는 그대로: 위 상태 줄 + 줄 모양에 "-"(오류 화면으로 바꾸지 않는다).
          <>
            <RefreshStatus
              className="-mb-2 px-1"
              updatedAt={query.dataUpdatedAt}
              refreshing={query.isFetching}
              failed
              onRefresh={() => void query.refetch()}
            />
            <ValueUnavailableRows />
          </>
        ) : notices.length === 0 ? (
          <Card padding="none">
            <EmptyState icon={Megaphone} title={t('notice.empty')} />
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            <Card padding="list">
              <RowList inset="none">
                {notices.map((notice) => (
                  <li key={notice.id}>
                    <NoticeRow notice={notice} />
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
            />
          </div>
        )}
      </PageContent>
    </Page>
  )
}

function NoticeRow({ notice }: { notice: NoticeSummary }) {
  const t = useT()
  const locale = useLocale()
  return (
    <ListRow
      to={`/menu/notices/${encodeURIComponent(notice.id)}`}
      title={<span className="line-clamp-2">{notice.title}</span>}
      badge={notice.important && <Badge tone="action">{t('notice.important')}</Badge>}
      description={
        // 안 읽은 글: 날짜 줄 앞 점(알림 화면과 같은 자리). 오른쪽 끝에 두면 제목과 화살표 사이에 떠 보이고 큰 글씨에서 글자 칸을 빼앗는다.
        <span className="flex items-center gap-1.5">
          {!notice.read && (
            <>
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-primary" />
              <span className="sr-only">{t('notice.unread')}, </span>
            </>
          )}
          {/* 분류는 일반이 아닐 때만 날짜 앞 회색 글자로(토스 공지처럼 필터 없이). 범주색·배지는 쓰지 않는다(배지는 중요 공지 몫). */}
          <MetaLine
            className="min-w-0"
            items={[
              notice.category === 'installment' && t('notice.category.installment'),
              <span key="date" className="tabular-nums">
                {formatDateLabel(notice.publishedAt, locale)}
              </span>,
            ]}
          />
        </span>
      }
    />
  )
}
