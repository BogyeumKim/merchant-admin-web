import { useAppInfo } from '@/shared/auth'
import { useT } from '@/shared/i18n'
import { Section } from '@/shared/ui/card'
import { ListRow } from '@/shared/ui/list-row'
import { DetailList, type DetailListItem } from '@/shared/ui/detail-list'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/**
 * `/menu/app-info`: 앱·웹 버전과 오픈소스 라이선스(`/menu/app-info/licenses`). 탭 루트 맨 아래 작은 줄 대신 "앱 정보" 행으로 둔다
 * (토스·카카오페이·캐시노트 모두 전체메뉴/설정의 한 행으로 버전·라이선스를 묶는다. 바닥 줄은 찾기 어렵고 라이선스 자리가 없다).
 * 앱 버전은 앱이 `auth.token`에 실어 준 값을 그대로 보인다. 옛 앱·브라우저 개발처럼 값이 없으면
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
          value: t('appInfo.appVersionValue', {
            version: appInfo.version,
            platform: t(`appInfo.platform.${appInfo.platform}`),
          }),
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
