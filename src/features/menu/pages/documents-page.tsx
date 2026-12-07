import { FileText } from 'lucide-react'

import { DOCUMENT_TYPES, useRecentDocumentsData } from '@/entities/document'
import { useT } from '@/shared/i18n'
import { monthKeyOf } from '@/shared/lib/date'
import { formatDate, formatYearMonth } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

import { useDocumentScopeLabel } from '../model/use-document-scope-label'
import { DOCUMENT_TYPE_ICON } from '../ui/document-type-icon'

/**
 * `/menu/documents`: 서류 종류(누르면 발급 화면) + 최근 발급 목록.
 * 종류를 먼저 고르게 한 것은 토스페이먼츠·KG이니시스 가맹점 관리자의 "증빙/서류" 메뉴와 같다: 종류마다 담는 내용이 달라
 * 사장님이 "무엇을 떼러 왔는지"부터 고른다. 발급 화면 안에서도 종류를 바꿀 수 있다.
 */
export function DocumentsPage() {
  const t = useT()

  return (
    <Page>
      <PageHeader title={t('menu.documents')} backTo="/menu" />
      <PageContent>
        {/* 서버 계약 전이라 실제 서류가 나오지 않는다. 증빙으로 쓰지 않게 맨 위에 알린다. */}
        <Notice tone="warning" title={t('doc.sample.title')}>
          {t('doc.sample.body')}
        </Notice>

        <Section title={t('doc.types')} padding="list">
          <RowList>
            {DOCUMENT_TYPES.map((type) => (
              <li key={type}>
                <ListRow
                  icon={DOCUMENT_TYPE_ICON[type]}
                  // 서류는 메뉴 범주색 teal(카탈로그 "서류 발급"과 같다). 아래 최근 발급 목록은 기록이라 무채색.
                  iconTone="teal"
                  to={`/menu/documents/${type}`}
                  title={t(`doc.type.${type}`)}
                  description={t(`doc.typeHint.${type}`)}
                />
              </li>
            ))}
          </RowList>
        </Section>

        <RecentDocuments />
      </PageContent>
    </Page>
  )
}

/**
 * 최근 발급 목록(보기만). 파일을 다시 내려받는 동작은 두지 않는다: WebView는 내려받기를 할 수 없고(엑셀 내보내기와 같은 결정),
 * 동작하지 않는 버튼은 두지 않는다. 그래서 행은 누를 수 없는 정적 행이다.
 */
function RecentDocuments() {
  const t = useT()
  const locale = useLocale()
  const query = useRecentDocumentsData()
  const scopeLabel = useDocumentScopeLabel()

  // 못 불러와도 묶음 자리는 그대로: 제목 아래 상태 줄 + 줄 모양에 "-"(오류 화면으로 바꾸지 않는다).
  if (query.isError) {
    return (
      <section className="flex flex-col gap-2">
        {/* `Section`은 본문을 카드로 감싸 "-" 줄 카드가 겹치므로 같은 제목 모양만 따로 둔다. */}
        <h2 className="px-1 text-sm font-medium text-muted-foreground">{t('doc.recent')}</h2>
        <RefreshStatus
          className="-my-1 px-1"
          updatedAt={query.dataUpdatedAt}
          refreshing={query.isFetching}
          failed
          onRefresh={() => void query.refetch()}
        />
        <ValueUnavailableRows />
      </section>
    )
  }

  return (
    <Section title={t('doc.recent')} padding={query.isSuccess && query.data.items.length > 0 ? 'list' : 'none'}>
      {query.isPending ? (
        <ListSkeleton rows={3} value={false} />
      ) : query.data.items.length === 0 ? (
        <EmptyState icon={FileText} title={t('doc.recentEmpty')} />
      ) : (
        <RowList>
          {query.data.items.map((doc) => (
            <li key={doc.id}>
              <ListRow
                icon={DOCUMENT_TYPE_ICON[doc.type]}
                title={t(`doc.type.${doc.type}`)}
                // 서류 번호는 문의할 때 불러 줘야 하는 값이라 말줄임하는 캡션 줄이 아니라 줄바꿈되는 보조 줄 안에 둔다.
                description={
                  <>
                    <MetaLine
                      items={[formatYearMonth(monthKeyOf(doc.from), locale), scopeLabel(doc.scopeName)]}
                    />
                    <MetaLine
                      className="text-xs break-all tabular-nums"
                      items={[t('doc.number', { number: doc.documentNumber }), formatDate(doc.issuedAt, locale)]}
                    />
                  </>
                }
              />
            </li>
          ))}
        </RowList>
      )}
    </Section>
  )
}
