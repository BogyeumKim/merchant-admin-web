import { Megaphone } from 'lucide-react'

import { useNoticesData, type NoticeSummary } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { formatDateLabel } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Card } from '@/shared/ui/card'
import { coinMultipleIcon, megaphoneLoudIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

/** `/menu/notices`: 최신순(서버 정렬) 무한 스크롤. 중요 고정·읽음 표시는 서버 계약에 없어 두지 않는다. */
export function NoticesPage() {
  const t = useT()
  const query = useNoticesData()

  const notices = query.data?.pages.flatMap((page) => page.items) ?? []

  return (
    <Page>
      <PageHeader title={t('menu.notices')} backTo="/menu" />
      <PageContent>
        {query.isPending ? (
          <ListSkeleton value={false} />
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
              <RowList>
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
      // 무이자 할부 안내는 동전, 그 밖은 확성기(뜻은 날짜 앞 분류 글자가 전한다).
      icon={notice.category === 'installment' ? coinMultipleIcon : megaphoneLoudIcon}
      to={`/menu/notices/${encodeURIComponent(notice.id)}`}
      // 제목은 자르지 않는다: 제목 끝("…변경 안내 (2차)")이 공지를 가르는 경우가 많고, 큰 글씨에서 두 줄 자르기는 뜻을 가린다.
      title={notice.title}
      description={
        // 분류는 일반이 아닐 때만 날짜 앞 회색 글자로(토스 공지처럼 필터 없이). 범주색·배지는 쓰지 않는다.
        <MetaLine
          items={[
            notice.category === 'installment' && t('notice.category.installment'),
            <span key="date" className="tabular-nums">
              {formatDateLabel(notice.date, locale)}
            </span>,
          ]}
        />
      }
    />
  )
}
