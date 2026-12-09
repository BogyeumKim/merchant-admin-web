import { MENU_CATALOG, tabRootPath } from '@/entities/menu'
import { ListDetailLayout } from '@/shared/ui/list-detail'

import { MenuItemScreen } from './menu-detail-page'
import { MenuPage } from './menu-page'

/**
 * 넓은 창에서 아직 아무 항목도 고르지 않았을 때 오른쪽 칸에 보일 항목: 카탈로그의 첫 화면 항목(가맹점 정보).
 * Android 12L 설정 두 칸(`PreferenceHeaderFragmentCompat`)이 첫 머리 항목을 열어 두는 것과 같다: 설정형 목록은
 * 빈 칸("항목을 골라 주세요")보다 첫 항목을 바로 보여 주는 편이 넓은 화면을 비워 두지 않는다.
 * 주소는 `/menu` 그대로다(탭 루트라 `canGoBack: false`, 히스토리를 쌓지 않는다).
 */
const DEFAULT_ITEM = MENU_CATALOG.menu.sections.flatMap((section) => section.items).find((item) => item.kind === 'page')

const DEFAULT_DETAIL = DEFAULT_ITEM && {
  path: `${tabRootPath('menu')}/${DEFAULT_ITEM.id}`,
  element: <MenuItemScreen menuId={DEFAULT_ITEM.id} />,
}

/**
 * `/menu` 라우트 요소: 전체메뉴 탭 루트(메뉴 목록)와 메뉴 화면(자식 라우트)의 목록·상세 묶음.
 * 좁은 창은 예전과 같고(탭 루트 목록 → 한 화면씩), 넓은 창은 왼쪽 메뉴 목록·오른쪽 메뉴 화면이다.
 * 설정·로그아웃(앱 동작)과 카카오톡 상담(외부 링크)은 목록에서 바로 실행되고 오른쪽 칸을 바꾸지 않는다.
 */
export function MenuTabPage() {
  return (
    <ListDetailLayout defaultDetail={DEFAULT_DETAIL}>
      <MenuPage />
    </ListDetailLayout>
  )
}
