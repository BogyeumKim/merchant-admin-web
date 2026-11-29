import { useParams } from 'react-router'

import { MenuPlaceholderPage } from '@/entities/menu'

import { FaqPage } from './faq-page'
import { MerchantInfoPage } from './merchant-info-page'
import { NoticesPage } from './notices-page'
import { TermsPage } from './terms-page'

/** `/menu/:menuId`. 만든 화면만 전용 페이지로 보내고 나머지는 자리표시. */
export function MenuDetailPage() {
  const { menuId } = useParams()
  if (menuId === 'notices') return <NoticesPage />
  if (menuId === 'faq') return <FaqPage />
  if (menuId === 'terms') return <TermsPage />
  if (menuId === 'merchant-info') return <MerchantInfoPage />
  return <MenuPlaceholderPage tab="menu" itemId={menuId} />
}
