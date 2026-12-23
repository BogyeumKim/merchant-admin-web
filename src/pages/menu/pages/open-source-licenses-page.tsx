import { useOpenSourceLicensesData } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { Card } from '@/shared/ui/card'
import { documentTextIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

/**
 * `/menu/app-info/licenses`: 이 웹 번들에 들어간 오픈소스 목록. 이름 / "버전 · 라이선스" / 저작권 줄.
 * 목록은 빌드가 산출물에 쓴 같은 출처 JSON이다(`vite-plugins/open-source-licenses.ts`, 외부 주소 없음: CSP 'self').
 * 토스·카카오페이 오픈소스 고지처럼 보기 전용이고 누르는 동작은 없다. 전문(全文)은 각 라이선스 이름(SPDX)으로 찾을 수 있다.
 * 개발 서버에서는 마지막 `npm run build` 결과를 보여 주고, 빌드한 적이 없으면 빈 상태다.
 */
export function OpenSourceLicensesPage() {
  const t = useT()
  const query = useOpenSourceLicensesData()

  return (
    <Page>
      <PageHeader title={t('appInfo.openSource')} backTo="/menu/app-info" />
      <PageContent>
        <p className="px-1 text-sm text-muted-foreground">{t('appInfo.openSourceIntro')}</p>
        {query.isPending ? (
          <ListSkeleton rows={5} icon={false} value={false} />
        ) : query.isError ? (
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
        ) : query.data.length === 0 ? (
          <Card padding="none">
            <EmptyState icon={documentTextIcon} title={t('appInfo.openSourceEmpty')} />
          </Card>
        ) : (
          <Card padding="list">
            <RowList inset="none">
              {query.data.map((entry) => (
                // 화면 밖 행은 그리기를 건너뛴다(수십 개 정적 목록).
                <li
                  key={`${entry.name}@${entry.version}`}
                  className="[contain-intrinsic-size:auto_5rem] [content-visibility:auto]"
                >
                  <ListRow
                    title={<span className="break-all">{entry.name}</span>}
                    description={<MetaLine className="tabular-nums" items={[entry.version, entry.license]} />}
                    caption={entry.copyright.join(' ')}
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
