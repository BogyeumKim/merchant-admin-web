import { TabMenuList } from '@/entities/menu'
import { postToApp } from '@/shared/bridge'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/**
 * 전체메뉴 탭 루트. 액션 메뉴는 앱에 요청만 한다.
 * - 생체 인증 로그인·설정: 앱 네이티브 화면이라 `nav.openNative`로 열어 달라고 한다.
 *   생체 인증의 사용 여부·대상 여부는 앱 화면이 보여 주고 웹은 상태를 갖지 않는다(상태를 두 곳에 두지 않기).
 * - 로그아웃: 앱이 확인 대화상자 → 서버 로그아웃 → `auth.cleared`.
 */
export function MenuPage() {
  const t = useT()

  return (
    <Page>
      <PageHeader title={t('tab.menu')} />
      <PageContent>
        <TabMenuList
          tab="menu"
          onAction={(action) => {
            if (!tryAcquireNavigation()) return
            switch (action) {
              case 'openBiometric':
                postToApp('nav.openNative', { screen: 'biometric' })
                return
              case 'openSettings':
                postToApp('nav.openNative', { screen: 'settings' })
                return
              case 'signOut':
                postToApp('auth.signOutRequest', {})
                return
              default: {
                // 카탈로그에 액션이 늘었는데 여기서 다루지 않으면 컴파일 에러가 나게 한다.
                const unhandled: never = action
                return unhandled
              }
            }
          }}
        />
        {/* 문의할 때 어느 배포를 보고 있는지 알 수 있게 맨 아래 작게 둔다(앱 버전은 앱 설정 화면에 있다). */}
        <p className="px-1 text-center text-xs text-muted-foreground tabular-nums">
          {t('menu.webVersion')} {__WEB_VERSION__}
        </p>
      </PageContent>
    </Page>
  )
}
