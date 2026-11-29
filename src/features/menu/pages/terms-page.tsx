import { ScrollText } from 'lucide-react'

import { useTermsListData } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { formatDate } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'

/** `/menu/terms`: 약관 목록(제목 + 시행일). 지금 본문은 모두 예시 문구라 위에 안내를 둔다. */
export function TermsPage() {
  const t = useT()
  const locale = useLocale()
  const query = useTermsListData()

  return (
    <Page>
      <PageHeader title={t('menu.terms')} backTo="/menu" />
      <PageContent>
        <Notice tone="warning" title={t('terms.sample.title')}>
          {t('terms.sample.body')}
        </Notice>
        {query.isPending ? (
          <ListSkeleton rows={3} icon={false} />
        ) : query.isError ? (
          <Card padding="none">
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </Card>
        ) : query.data.items.length === 0 ? (
          <Card padding="none">
            <EmptyState icon={ScrollText} title={t('terms.empty')} />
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
