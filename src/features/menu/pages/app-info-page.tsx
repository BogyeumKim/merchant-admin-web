import { useT } from '@/shared/i18n'
import { Section } from '@/shared/ui/card'
import { DetailList } from '@/shared/ui/detail-list'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/**
 * `/menu/app-info`: 웹 버전과 오픈소스 고지 자리. 탭 루트 맨 아래 작은 줄 대신 "앱 정보" 행으로 둔다
 * (토스·카카오페이·캐시노트 모두 전체메뉴/설정의 한 행으로 버전·라이선스를 묶는다. 바닥 줄은 찾기 어렵고 라이선스 자리가 없다).
 * 앱 버전은 앱 설정 화면이 이미 보여 주므로 여기서 다시 그리지 않고 어디 있는지만 알린다.
 */
export function AppInfoPage() {
  const t = useT()

  return (
    <Page>
      <PageHeader title={t('menu.appInfo')} backTo="/menu" />
      <PageContent>
        <Section title={t('appInfo.version')} padding="list">
          <DetailList
            items={[{ label: t('menu.webVersion'), value: __WEB_VERSION__, hint: t('appInfo.appVersionHint') }]}
          />
        </Section>

        {/* 고지 목록은 빌드에서 뽑아 정적 파일로 둘 예정이다(외부 주소를 열지 않는다: CSP 'self'). */}
        <Section title={t('appInfo.openSource')}>
          <p className="text-base text-muted-foreground">{t('appInfo.openSourcePreparing')}</p>
        </Section>
      </PageContent>
    </Page>
  )
}
