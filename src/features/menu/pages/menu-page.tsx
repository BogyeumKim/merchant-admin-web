import { TabMenuList } from '@/entities/menu'
import { postToApp } from '@/shared/bridge'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/** 전체메뉴 탭 루트. 로그아웃은 앱에 요청만 한다(앱이 확인 대화상자 → 서버 로그아웃 → `auth.cleared`). */
export function MenuPage() {
  const t = useT()

  // 액션은 지금 로그아웃 하나뿐이다. 늘어나면 action 값으로 나눈다.
  const handleAction = () => {
    if (tryAcquireNavigation()) postToApp('auth.signOutRequest', {})
  }

  return (
    <Page>
      <PageHeader title={t('tab.menu')} />
      <PageContent>
        <TabMenuList tab="menu" onAction={handleAction} />
      </PageContent>
    </Page>
  )
}
