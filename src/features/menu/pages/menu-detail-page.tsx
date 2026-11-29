import { useParams } from 'react-router'

import { MenuPlaceholderPage } from '@/entities/menu'

/** `/menu/:menuId` (공지사항, 자주 묻는 질문 등 자리). */
export function MenuDetailPage() {
  const { menuId } = useParams()
  return <MenuPlaceholderPage tab="menu" itemId={menuId} />
}
