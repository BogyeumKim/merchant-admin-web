import { useT } from '@/shared/i18n'
import { Card } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { OPEN_SOURCE_LICENSES } from '../generated/open-source-licenses'

/**
 * `/menu/app-info/licenses`: 이 웹이 쓰는 오픈소스(운영 의존성 트리) 목록. 이름 / "버전 · 라이선스" / 저작권 줄.
 * 목록은 빌드 때 node_modules에서 뽑은 정적 파일(`scripts/generate-licenses.mjs`)이라 조회·외부 주소가 없다(CSP 'self').
 * 토스·카카오페이 오픈소스 고지처럼 보기 전용이고 누르는 동작은 없다. 전문(全文)은 각 라이선스 이름(SPDX)으로 찾을 수 있다.
 */
export function OpenSourceLicensesPage() {
  const t = useT()
  return (
    <Page>
      <PageHeader title={t('appInfo.openSource')} backTo="/menu/app-info" />
      <PageContent>
        <p className="px-1 text-sm text-muted-foreground">{t('appInfo.openSourceIntro')}</p>
        <Card padding="list">
          <RowList inset="none">
            {OPEN_SOURCE_LICENSES.map((entry) => (
              // 화면 밖 행은 그리기를 건너뛴다(100개 남짓 정적 목록).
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
      </PageContent>
    </Page>
  )
}
