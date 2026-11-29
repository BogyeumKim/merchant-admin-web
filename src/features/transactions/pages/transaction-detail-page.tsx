import { useParams } from 'react-router'

import { MenuPlaceholderPage } from '@/entities/menu'

/** `/transactions/:menuId`. 실제 화면이 생기면 라우터에서 해당 id만 전용 페이지로 바꾼다. */
export function TransactionDetailPage() {
  const { menuId } = useParams()
  return <MenuPlaceholderPage tab="transactions" itemId={menuId} />
}
