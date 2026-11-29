import { useParams } from 'react-router'

import { MenuPlaceholderPage } from '@/entities/menu'

import { CashReceiptsPage } from './cash-receipts-page'

/** `/transactions/:menuId`. 실제 화면이 생기면 라우터에서 해당 id만 전용 페이지로 바꾼다. */
export function TransactionDetailPage() {
  const { menuId } = useParams()
  if (menuId === 'cash-receipts') return <CashReceiptsPage />
  return <MenuPlaceholderPage tab="transactions" itemId={menuId} />
}
