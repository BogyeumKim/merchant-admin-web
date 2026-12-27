import { useParams } from 'react-router'

import { MenuItemGate } from '@/entities/menu'
import { useTermsDetailData } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { formatDate } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Card } from '@/shared/ui/card'
import { questionCircleIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { SampleNotice } from '@/shared/ui/sample-badge'
import { LoadFailedRetry } from '@/shared/ui/load-failed-retry'
import { SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

/**
 * `/menu/terms/:termsId`: 시행일 + 조항(plain text). 이전 버전 선택은 서버 계약 전이라 넣지 않았다
 * (docs/pending-decisions.md "약관 이전 버전 보기").
 */
export function TermsDetailPage() {
  return (
    <MenuItemGate tab="menu" menuId="terms">
      <TermsDetail />
    </MenuItemGate>
  )
}

function TermsDetail() {
  const t = useT()
  const locale = useLocale()
  const { termsId = '' } = useParams()
  const query = useTermsDetailData(termsId)

  return (
    <Page>
      <PageHeader title={t('menu.terms')} backTo="/menu/terms" />
      <PageContent>
        <SampleNotice title={t('terms.sample.title')}>{t('terms.sample.body')}</SampleNotice>
        {query.isPending ? (
          // 실제 약관과 같은 틀(머리: 제목 2xl·시행일 sm, 조항: 제목 base·문단 sm)에 글자 줄 자리표시를 둔다.
          <Card role="status">
            <span className="sr-only">{t('common.loading')}</span>
            <div className="flex flex-col gap-2">
              <SkeletonText size="2xl" className="w-3/5 leading-snug" />
              <SkeletonText size="sm" className="w-1/3" />
            </div>
            <div className="flex flex-col gap-2">
              <SkeletonText className="w-1/2" />
              <div>
                <SkeletonText size="sm" className="w-full leading-relaxed" />
                <SkeletonText size="sm" className="w-5/6 leading-relaxed" />
              </div>
            </div>
          </Card>
        ) : query.isError && query.error.status === 404 ? (
          <Card padding="none">
            <EmptyState icon={questionCircleIcon} title={t('terms.notFound')} />
          </Card>
        ) : query.isError ? (
          // 못 불러와도 같은 머리 모양: 제목·시행일 자리는 "-", 머리 아래 "불러오지 못했어요 [다시 시도]".
          <Card>
            <header className="flex flex-col gap-2">
              <h2 className="text-2xl leading-snug font-bold">
                <ValueUnavailable />
              </h2>
              <p className="text-sm text-muted-foreground">
                {t('terms.effectiveDate')} <ValueUnavailable />
              </p>
              <LoadFailedRetry
                className="pt-2"
                error={query.error}
                retrying={query.isFetching}
                onRetry={() => void query.refetch()}
              />
            </header>
          </Card>
        ) : (
          <Card>
            {/* 공지 상세와 같은 머리: 큰 제목 + 회색 요약 줄(시행일). 상단 바는 메뉴 이름(긴 약관 제목이 바에서 꺾이지 않게). */}
            <header className="flex flex-col gap-2">
              <h2 className="text-2xl leading-snug font-bold">{query.data.title}</h2>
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
