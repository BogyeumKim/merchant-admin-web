import { lazy, Suspense, type ComponentType } from 'react'
import { useOutlet, useParams } from 'react-router'

import { MenuItemGate, MenuPlaceholderPage } from '@/entities/menu'
import { ListDetailLayout } from '@/shared/ui/list-detail'

import { CancelRequestPage } from './cancel-request-page'
import { CancelRequestsPage } from './cancel-requests-page'
import { CashReceiptDetailPage } from './cash-receipt-detail-page'
import { CashReceiptsPage } from './cash-receipts-page'
import { FailedTransactionPage } from './failed-transaction-page'
import { FailedTransactionsPage } from './failed-transactions-page'
import { KakaoRequestDetailPage, SmsRequestDetailPage } from './payment-request-detail-page'
import { KakaoHistoryPage, SmsHistoryPage } from './payment-request-history-page'
import { TransactionHistoryItemPage } from './transaction-history-item-page'
import { TransactionHistoryPage } from './transaction-history-page'
import { TransactionReceiptPage } from './transaction-receipt-page'

/**
 * 매출 리포트는 차트 라이브러리(recharts)를 써서 따로 받는다: 거래 탭 첫 화면·다른 메뉴는 차트 코드를 받지 않는다.
 * 메뉴 이동은 전환(transition)이라 받는 동안 이전 화면이 남고, 주소로 바로 열 때만 잠깐 빈 화면이다.
 */
const SalesReportPage = lazy(() =>
  import('./sales-report-page').then((module) => ({ default: module.SalesReportPage })),
)

/** 결제 요청은 폼 라이브러리(react-hook-form)를 이 화면만 써서 매출 리포트처럼 따로 받는다. */
const PaymentRequestPage = lazy(() =>
  import('./payment-request-page').then((module) => ({ default: module.PaymentRequestPage })),
)

type ListDetailScreens = { List: ComponentType; Detail: ComponentType<{ id: string }> }

/**
 * 목록 → 항목 상세가 있는 메뉴(메뉴 id → 두 화면). 넓은 창에서는 두 칸(`ListDetailLayout`), 좁은 창은 지금처럼 한 화면씩.
 * 상세 주소는 `/transactions/<menuId>/<itemId>` 하나로 같다. 화면이 생기면 한 줄씩 더한다.
 */
const LIST_DETAIL: Partial<Record<string, ListDetailScreens>> = {
  history: { List: TransactionHistoryPage, Detail: TransactionHistoryItemPage },
  failed: { List: FailedTransactionsPage, Detail: FailedTransactionPage },
  'cancel-requests': { List: CancelRequestsPage, Detail: CancelRequestPage },
  'cash-receipts': { List: CashReceiptsPage, Detail: CashReceiptDetailPage },
  'sms-history': { List: SmsHistoryPage, Detail: SmsRequestDetailPage },
  'kakao-history': { List: KakaoHistoryPage, Detail: KakaoRequestDetailPage },
}

/**
 * `/transactions/:menuId`(자식 `:itemId`). 카탈로그의 `requires`·`permission`으로 한 번 감싼 뒤(URL로 직접 연 막힌 메뉴 안내, 상세 포함)
 * 만든 화면만 menuId로 골라 연결하고, 나머지는 준비 중 화면.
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
  const item = useOutlet()
  const screens = menuId ? LIST_DETAIL[menuId] : undefined
  if (screens) {
    return (
      <ListDetailLayout>
        <screens.List />
      </ListDetailLayout>
    )
  }
  // 목록이 아닌 메뉴 아래 주소(손으로 친 주소 등)는 자식 라우트(준비 중 화면)가 그린다.
  if (item) return item
  // key: 채널이 바뀌면(문자 → 카카오톡) 입력 상태를 새로 시작한다.
  if (menuId === 'sms-request' || menuId === 'kakao-request') {
    return (
      <Suspense fallback={null}>
        <PaymentRequestPage key={menuId} channel={menuId === 'sms-request' ? 'sms' : 'kakao'} />
      </Suspense>
    )
  }
  if (menuId === 'sales-report') {
    return (
      <Suspense fallback={null}>
        <SalesReportPage />
      </Suspense>
    )
  }
  return <MenuPlaceholderPage tab="transactions" itemId={menuId} />
}

/**
 * `/transactions/:menuId/:itemId`: 메뉴 안 항목 하나의 상세(위 `MenuScreen`의 자식). 기능 상태는 상위 메뉴의 게이트를 따른다.
 * `key`로 id가 바뀌면 화면 상태를 새로 시작한다.
 */
export function TransactionItemPage() {
  const { menuId, itemId = '' } = useParams()
  const Detail = menuId ? LIST_DETAIL[menuId]?.Detail : undefined
  if (Detail) return <Detail key={itemId} id={itemId} />
  return <MenuPlaceholderPage tab="transactions" itemId={undefined} />
}

/**
 * `/transactions/:menuId/:itemId/receipt`: 거래 상세에서 여는 웹 영수증(거래내역 메뉴에만 있다).
 * 상세의 자식 주소라 넓은 창에서는 같은 오른쪽 칸 안에서 열린다. 다른 메뉴 아래 같은 모양 주소는 준비 중 화면.
 */
export function TransactionItemReceiptPage() {
  const { menuId, itemId = '' } = useParams()
  if (menuId === 'history') return <TransactionReceiptPage key={itemId} id={itemId} />
  return <MenuPlaceholderPage tab="transactions" itemId={undefined} />
}
