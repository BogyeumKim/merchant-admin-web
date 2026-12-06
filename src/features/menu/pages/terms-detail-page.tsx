import { FileQuestion } from 'lucide-react'
import { useParams } from 'react-router'

import { useTermsDetailData } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { formatDate } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { Skeleton } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

/**
 * `/menu/terms/:termsId`: 시행일 + 조항(plain text). 이전 버전 선택은 서버 계약 전이라 넣지 않았다
 * (docs/pending-decisions.md "약관 이전 버전 보기").
 */
export function TermsDetailPage() {
  const t = useT()
  const locale = useLocale()
  const { termsId = '' } = useParams()
  const query = useTermsDetailData(termsId)

  return (
    <Page>
      <PageHeader title={t('menu.terms')} backTo="/menu/terms" />
      <PageContent>
        <Notice tone="warning" title={t('terms.sample.title')}>
          {t('terms.sample.body')}
        </Notice>
        {query.isPending ? (
          <Card>
            <div role="status" className="flex flex-col gap-3">
              <span className="sr-only">{t('common.loading')}</span>
              <Skeleton className="h-7 w-3/5" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="mt-4 h-5 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          </Card>
        ) : query.isError && query.error.status === 404 ? (
          <Card padding="none">
            <EmptyState icon={FileQuestion} title={t('terms.notFound')} />
          </Card>
        ) : query.isError ? (
          // 못 불러와도 같은 머리 모양: 제목·시행일 자리는 "-", 머리 아래 "불러오지 못했어요 ↻".
          <Card>
            <header className="flex flex-col gap-2">
              <h2 className="text-2xl leading-snug font-bold">
                <ValueUnavailable />
              </h2>
              <p className="text-sm text-muted-foreground">
                {t('terms.effectiveDate')} <ValueUnavailable />
              </p>
              <RefreshStatus
                updatedAt={query.dataUpdatedAt}
                refreshing={query.isFetching}
                failed
                onRefresh={() => void query.refetch()}
              />
            </header>
          </Card>
        ) : (
          <Card>
            {/* 공지 상세와 같은 머리: 큰 제목 + 회색 요약 줄(시행일). 상단 바는 메뉴 이름(긴 약관 제목이 바에서 꺾이지 않게). */}
            <header className="flex flex-col gap-2">
              <h2 className="text-2xl leading-snug font-bold break-keep">{query.data.title}</h2>
              <p className="text-sm text-muted-foreground tabular-nums">
                {t('terms.effectiveDate')} {formatDate(query.data.effectiveDate, locale)}
              </p>
            </header>
            <div className="flex flex-col gap-6">
              {query.data.sections.map((section) => (
                <section key={section.heading} className="flex flex-col gap-2">
                  <h3 className="text-base font-semibold">{section.heading}</h3>
                  {section.paragraphs.map((paragraph, index) => (
                    // 문단은 순서만 있고 id가 없다. 목록이 바뀌지 않으므로 인덱스 키로 충분하다.
                    <p key={index} className="text-sm leading-relaxed break-words whitespace-pre-line">
                      {paragraph}
                    </p>
                  ))}
                </section>
              ))}
            </div>
          </Card>
        )}
      </PageContent>
    </Page>
  )
}
