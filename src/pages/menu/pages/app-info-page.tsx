import { useAppInfo } from '@/shared/auth'
import { useT } from '@/shared/i18n'
import { Section } from '@/shared/ui/card'
import { ListRow } from '@/shared/ui/list-row'
import { DetailList, type DetailListItem } from '@/shared/ui/detail-list'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/**
 * `/menu/app-info`: 앱·웹 버전과 오픈소스 라이선스(`/menu/app-info/licenses`). 탭 루트 맨 아래 작은 줄 대신 "앱 정보" 행으로 둔다
 * (토스·카카오페이·캐시노트 모두 전체메뉴/설정의 한 행으로 버전·라이선스를 묶는다. 바닥 줄은 찾기 어렵고 라이선스 자리가 없다).
 * 앱 버전은 앱이 `auth.token`에 실어 준 버전(`appVersion`)만 보인다. 앱 설정 화면은 "1.0.0 (1)"(버전 + 빌드)인데
 * 브리지에는 빌드 번호가 없어(`appPlatform`은 헤더용) 플랫폼 이름을 괄호에 넣지 않는다: "1.0.0 (Android)"가 앱의 "(1)"과
 * 다른 뜻으로 읽혔다(2026-12-07 기기 점검). 옛 앱·브라우저 개발처럼 값이 없으면
 * 앱 설정 화면에서 볼 수 있다고만 알린다.
 */
export function AppInfoPage() {
  const t = useT()
  const appInfo = useAppInfo()

  const webVersion: DetailListItem = { label: t('menu.webVersion'), value: __WEB_VERSION__ }
  const items: DetailListItem[] = appInfo
    ? [
        {
          label: t('appInfo.appVersion'),
          value: appInfo.version,
        },
        webVersion,
      ]
    : [{ ...webVersion, hint: t('appInfo.appVersionHint') }]

  return (
    <Page>
      <PageHeader title={t('menu.appInfo')} backTo="/menu" />
      <PageContent>
        <Section title={t('appInfo.version')} padding="list">
          <DetailList items={items} />
        </Section>

        {/* 고지 목록은 빌드에서 뽑은 정적 파일이다(외부 주소를 열지 않는다: CSP 'self'). */}
        <Section padding="list">
          <ListRow to="/menu/app-info/licenses" title={t('appInfo.openSource')} />
        </Section>
      </PageContent>
    </Page>
  )
}
