import { createBrowserRouter, Navigate } from 'react-router'

import { RootLayout } from './layouts/root-layout'
import { NotFoundPage, RouteErrorPage } from './route-error-page'

/**
 * 탭마다 WebView 하나가 자기 탭 루트(`/transactions`, `/settlement`, `/menu`)로 연다.
 * 탭(feature)별로 코드를 나눠 받는다: 거래 탭 WebView는 정산 코드를 내려받지 않는다.
 * 메뉴 항목 경로(`/<tab>/<id>`)는 `entities/menu`의 `MENU_CATALOG`가 정한다.
 */
export const router = createBrowserRouter([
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
        ],
      },
      {
        path: 'menu',
        children: [
          { index: true, lazy: async () => ({ Component: (await import('@/features/menu')).MenuPage }) },
          { path: ':menuId', lazy: async () => ({ Component: (await import('@/features/menu')).MenuDetailPage }) },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
