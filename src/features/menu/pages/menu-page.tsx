import { TabMenuList } from '@/entities/menu'
import { postToApp } from '@/shared/bridge'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/**
 * 전체메뉴 탭 루트. 액션 메뉴는 앱에 요청만 한다.
 * - 설정: 비밀번호 변경·알림 설정은 앱 네이티브 화면이라 `nav.openNative`로 열어 달라고 한다.
 * - 로그아웃: 앱이 확인 대화상자 → 서버 로그아웃 → `auth.cleared`.
 * 웹 버전은 맨 아래 작은 줄 대신 계정 묶음의 "앱 정보" 화면(`/menu/app-info`)에 둔다.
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
      </PageContent>
    </Page>
  )
}
