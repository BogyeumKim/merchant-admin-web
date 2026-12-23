import { useTermsListData } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { formatDate } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Card } from '@/shared/ui/card'
import { bookIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { SampleNotice } from '@/shared/ui/sample-badge'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

/** `/menu/terms`: 약관 목록(제목 + 시행일). 지금 본문은 모두 예시 문구라 위에 안내를 둔다. */
export function TermsPage() {
  const t = useT()
  const locale = useLocale()
  const query = useTermsListData()

  return (
    <Page>
      <PageHeader title={t('menu.terms')} backTo="/menu" />
      <PageContent>
        <SampleNotice title={t('terms.sample.title')}>{t('terms.sample.body')}</SampleNotice>
        {query.isPending ? (
          <ListSkeleton rows={3} icon={false} value={false} />
        ) : query.isError ? (
          // 못 불러와도 목록 자리는 그대로: 위 상태 줄 + 줄 모양에 "-"(오류 화면으로 바꾸지 않는다).
          <>
            <RefreshStatus
              className="-mb-2 px-1"
              updatedAt={query.dataUpdatedAt}
              refreshing={query.isFetching}
              failed={query.error}
              onRefresh={() => void query.refetch()}
            />
            <ValueUnavailableRows />
          </>
        ) : query.data.items.length === 0 ? (
          <Card padding="none">
            <EmptyState icon={bookIcon} title={t('terms.empty')} />
          </Card>
        ) : (
          <Card padding="list">
            <RowList inset="none">
              {query.data.items.map((terms) => (
                <li key={terms.id}>
                  <ListRow
                    to={`/menu/terms/${encodeURIComponent(terms.id)}`}
                    title={terms.title}
                    description={
                      <span className="tabular-nums">
                        {t('terms.effectiveDate')} {formatDate(terms.effectiveDate, locale)}
                      </span>
                    }
                  />
                </li>
              ))}
            </RowList>
          </Card>
        )}
      </PageContent>
    </Page>
  )
}
