import { Megaphone } from 'lucide-react'

import { useNoticesData, type NoticeSummary } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { formatDate } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'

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
          <Card padding="none">
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </Card>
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
      description={<span className="tabular-nums">{formatDate(notice.publishedAt, locale)}</span>}
      trailing={
        !notice.read && (
          <span className="flex shrink-0 items-center">
            <span aria-hidden className="size-2 rounded-full bg-primary" />
            <span className="sr-only">{t('notice.unread')}</span>
          </span>
        )
      }
    />
  )
}
