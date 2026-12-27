import type { ReactNode } from 'react'
import { useParams } from 'react-router'

import { MenuItemGate, MenuPlaceholderPage } from '@/entities/menu'

import { AppInfoPage } from './app-info-page'
import { FaqPage } from './faq-page'
import { InterestFreePage } from './interest-free-page'
import { MerchantInfoPage } from './merchant-info-page'
import { NoticesPage } from './notices-page'
import { NotificationsPage } from './notifications-page'
import { SettlementAccountPage } from './settlement-account-page'
import { TermsPage } from './terms-page'

/**
 * 만든 화면(메뉴 id → 화면). 카탈로그에만 있고 여기 없는 메뉴는 자리표시로 그린다.
 * 객체가 아니라 Map인 이유: 주소 조각이 `constructor` 같은 프로토타입 이름이어도 화면으로 잘못 찾지 않게.
 * 컴포넌트가 아니라 요소를 담는다: 렌더 중에 고른 컴포넌트 변수로 그리면 React가 매번 새 컴포넌트로 볼 수 있다.
 */
const PAGES = new Map<string, ReactNode>([
  ['merchant-info', <MerchantInfoPage />],
  ['settlement-account', <SettlementAccountPage />],
  ['notifications', <NotificationsPage />],
  ['notices', <NoticesPage />],
  ['interest-free', <InterestFreePage />],
  ['faq', <FaqPage />],
  ['terms', <TermsPage />],
  ['app-info', <AppInfoPage />],
])

/** 메뉴 항목 화면. 만든 화면만 전용 페이지로 보내고 나머지는 자리표시. 넓은 창의 기본 항목(`MenuTabPage`)도 이것으로 그린다. */
export function MenuItemScreen({ menuId }: { menuId: string | undefined }) {
  const page = menuId === undefined ? undefined : PAGES.get(menuId)
  return (
    <MenuItemGate tab="menu" menuId={menuId}>
      {page ?? <MenuPlaceholderPage tab="menu" itemId={menuId} />}
    </MenuItemGate>
  )
}

/** `/menu/:menuId`(전체메뉴 탭 루트 `MenuTabPage`의 자식: 넓은 창에서는 오른쪽 칸). */
export function MenuDetailPage() {
  const { menuId } = useParams()
  return <MenuItemScreen menuId={menuId} />
}
