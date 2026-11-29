import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'

import { RootLayout } from './layouts/root-layout'
import { NotFoundPage, RouteErrorPage } from './route-error-page'

/**
 * 탭마다 WebView 하나가 자기 탭 루트(`/transactions`, `/settlement`, `/menu`)로 연다.
 * 탭(feature)별로 코드를 나눠 받는다: 거래 탭 WebView는 정산 코드를 내려받지 않는다.
 * 메뉴 항목 경로(`/<tab>/<id>`)는 `entities/menu`의 `MENU_CATALOG`가 정한다.
 */
const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/transactions" replace /> },
      {
        path: 'transactions',
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import('@/features/transactions')).TransactionsPage }),
          },
          {
            path: ':menuId',
            lazy: async () => ({ Component: (await import('@/features/transactions')).TransactionDetailPage }),
          },
          {
            path: 'cash-receipts/:receiptId',
            lazy: async () => ({ Component: (await import('@/features/transactions')).CashReceiptDetailPage }),
          },
          {
            // 고정 경로(cash-receipts/:receiptId, sms-history/:requestId 등)가 동적 경로보다 우선한다(React Router 순위 규칙).
            path: ':menuId/:itemId',
            lazy: async () => ({ Component: (await import('@/features/transactions')).TransactionItemPage }),
          },
          {
            path: 'sms-history/:requestId',
            lazy: async () => ({ Component: (await import('@/features/transactions')).SmsRequestDetailPage }),
          },
          {
            path: 'kakao-history/:requestId',
            lazy: async () => ({ Component: (await import('@/features/transactions')).KakaoRequestDetailPage }),
          },
        ],
      },
      {
        path: 'settlement',
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import('@/features/settlement')).SettlementPage }),
          },
          {
            path: ':menuId',
            lazy: async () => ({ Component: (await import('@/features/settlement')).SettlementDetailPage }),
          },
          {
            path: 'history/:id',
            lazy: async () => ({ Component: (await import('@/features/settlement')).SettlementHistoryDetailPage }),
          },
          {
            path: 'prepayments/:id',
            lazy: async () => ({ Component: (await import('@/features/settlement')).PrepaymentDetailPage }),
          },
        ],
      },
      {
        path: 'menu',
        children: [
          { index: true, lazy: async () => ({ Component: (await import('@/features/menu')).MenuPage }) },
          { path: ':menuId', lazy: async () => ({ Component: (await import('@/features/menu')).MenuDetailPage }) },
          {
            path: 'notices/:noticeId',
            lazy: async () => ({ Component: (await import('@/features/menu')).NoticeDetailPage }),
          },
          {
            path: 'terms/:termsId',
            lazy: async () => ({ Component: (await import('@/features/menu')).TermsDetailPage }),
          },
          {
            path: 'merchant-info/:mid',
            lazy: async () => ({ Component: (await import('@/features/menu')).MerchantInfoDetailPage }),
          },
        ],
      },
      // 디자인 시안: 개발 서버에서만 등록한다. 운영 빌드는 이 분기가 false로 고정돼 시안 chunk가 생기지 않는다.
      ...(import.meta.env.DEV
        ? [
            {
              path: 'preview',
              children: [
                {
                  index: true,
                  lazy: async () => ({ Component: (await import('@/features/preview')).PreviewIndexPage }),
                },
                {
                  path: 'structure',
                  lazy: async () => ({ Component: (await import('@/features/preview')).PreviewStructurePage }),
                },
                {
                  path: ':screen',
                  lazy: async () => ({ Component: (await import('@/features/preview')).PreviewScreenPage }),
                },
              ],
            },
          ]
        : []),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

let router: ReturnType<typeof createBrowserRouter> | null = null

/**
 * 라우터는 만들 때 현재 주소를 읽는다. 모듈 평가 시점에 만들면 `main.tsx`가 URL 쿼리(theme·lang)를
 * 지우기 전 주소가 라우터 상태에 남으므로, `main.tsx`가 초기값 처리 뒤에 처음 부르게 한다.
 * 처음 부르는 순간 현재 탭의 lazy chunk를 받기 시작한다(토큰을 기다리는 동안 미리 받기).
 */
export function getRouter() {
  router ??= createBrowserRouter(routes)
  return router
}
