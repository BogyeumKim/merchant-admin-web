import { useParams } from 'react-router'

import { MenuItemGate, MenuPlaceholderPage } from '@/entities/menu'

import { CancelRequestsPage } from './cancel-requests-page'
import { CashReceiptsPage } from './cash-receipts-page'
import { FailedTransactionsPage } from './failed-transactions-page'
import { PaymentRequestHistoryPage } from './payment-request-history-page'
import { PaymentRequestPage } from './payment-request-page'
import { SalesReportPage } from './sales-report-page'
import { TransactionHistoryPage } from './transaction-history-page'

/**
 * `/transactions/:menuId`. 카탈로그의 `requires`로 한 번 감싼 뒤(URL로 직접 연 숨김·막힘 메뉴 안내),
 * 만든 화면만 menuId로 골라 연결하고(한 줄씩), 나머지는 준비 중 화면.
 */
export function TransactionDetailPage() {
  const { menuId } = useParams()
  return (
    <MenuItemGate tab="transactions" menuId={menuId}>
      <MenuScreen menuId={menuId} />
    </MenuItemGate>
  )
}

function MenuScreen({ menuId }: { menuId: string | undefined }) {
  if (menuId === 'history') return <TransactionHistoryPage />
  if (menuId === 'failed') return <FailedTransactionsPage />
  if (menuId === 'cancel-requests') return <CancelRequestsPage />
  if (menuId === 'cash-receipts') return <CashReceiptsPage />
  // key: 채널이 바뀌면(문자 → 카카오톡) 입력·필터 상태를 새로 시작한다.
  if (menuId === 'sms-request') return <PaymentRequestPage key={menuId} channel="sms" />
  if (menuId === 'kakao-request') return <PaymentRequestPage key={menuId} channel="kakao" />
  if (menuId === 'sms-history') return <PaymentRequestHistoryPage key={menuId} channel="sms" />
  if (menuId === 'kakao-history') return <PaymentRequestHistoryPage key={menuId} channel="kakao" />
  if (menuId === 'sales-report') return <SalesReportPage />
  return <MenuPlaceholderPage tab="transactions" itemId={menuId} />
}
