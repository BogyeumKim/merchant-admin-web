import { useParams } from 'react-router'

import { MenuPlaceholderPage } from '@/entities/menu'

/** `/settlement/:menuId`. 실제 화면이 생기면 라우터에서 해당 id만 전용 페이지로 바꾼다. */
export function SettlementDetailPage() {
  const { menuId } = useParams()
  return <MenuPlaceholderPage tab="settlement" itemId={menuId} />
}
