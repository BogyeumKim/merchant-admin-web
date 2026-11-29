import { useParams } from 'react-router'

import { MenuPlaceholderPage } from '@/entities/menu'

import { CancelRequestsPage } from './cancel-requests-page'
import { CashReceiptsPage } from './cash-receipts-page'
import { FailedTransactionsPage } from './failed-transactions-page'
import { TransactionHistoryPage } from './transaction-history-page'

/** `/transactions/:menuId`. 만든 화면만 menuId로 골라 연결하고(한 줄씩), 나머지는 준비 중 화면. */
export function TransactionDetailPage() {
  const { menuId } = useParams()
  if (menuId === 'history') return <TransactionHistoryPage />
  if (menuId === 'failed') return <FailedTransactionsPage />
  if (menuId === 'cancel-requests') return <CancelRequestsPage />
  if (menuId === 'cash-receipts') return <CashReceiptsPage />
  return <MenuPlaceholderPage tab="transactions" itemId={menuId} />
}
