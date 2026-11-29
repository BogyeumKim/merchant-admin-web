import { useParams } from 'react-router'

import { MenuItemGate, MenuPlaceholderPage } from '@/entities/menu'

import { CancelRequestPage } from './cancel-request-page'
import { FailedTransactionPage } from './failed-transaction-page'
import { TransactionHistoryItemPage } from './transaction-history-item-page'

/**
 * `/transactions/:menuId/:itemId`: 메뉴 화면 안 항목 하나의 상세. menuId로 화면을 고른다(메뉴마다 한 줄).
 * `key`로 id가 바뀌면 화면 상태를 새로 시작한다.
 */
export function TransactionItemPage() {
  const { menuId, itemId = '' } = useParams()
  // 상위 메뉴의 기능 상태를 따른다(예: 취소 요청 상세는 cancelRequest).
  return (
    <MenuItemGate tab="transactions" menuId={menuId}>
      <ItemScreen menuId={menuId} itemId={itemId} />
    </MenuItemGate>
  )
}

function ItemScreen({ menuId, itemId }: { menuId: string | undefined; itemId: string }) {
  if (menuId === 'history') return <TransactionHistoryItemPage key={itemId} id={itemId} />
  if (menuId === 'failed') return <FailedTransactionPage key={itemId} id={itemId} />
  if (menuId === 'cancel-requests') return <CancelRequestPage key={itemId} id={itemId} />
  return <MenuPlaceholderPage tab="transactions" itemId={undefined} />
}
