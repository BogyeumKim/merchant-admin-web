import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'

import { routerBasename } from '@/shared/lib/app-path'

import { RootLayout } from './layouts/root-layout'
import { NotFoundPage, RouteErrorPage } from './route-error-page'

/**
 * 탭마다 WebView 하나가 자기 탭 루트(`/transactions`, `/settlement`, `/menu`)로 연다.
 * 탭(page)별로 코드를 나눠 받는다: 거래 탭 WebView는 정산 코드를 내려받지 않는다.
 * 메뉴 항목 경로(`/<tab>/<id>`)는 `entities/menu`의 `MENU_CATALOG`가 정한다.
 * 거래·정산 탭의 항목 상세는 `/<tab>/<menuId>/<itemId>` 하나로, 메뉴 화면 라우트의 자식이다(목록·상세 두 칸이 목록을
 * 다시 마운트하지 않게). 어느 메뉴가 목록·상세인지는 각 page의 `LIST_DETAIL` 표가 정한다.
 * 전체메뉴 탭은 탭 루트 `/menu` 자체가 목록이고 `/menu/...` 전부가 자식이다(설정형 목록·상세).
 */
const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    // 첫 화면 코드를 받는 동안은 비워 둔다. 정하지 않으면 라우터가 열 때마다 경고한다.
    hydrateFallbackElement: <></>,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/transactions" replace /> },
      {
        path: 'transactions',
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import('@/pages/transactions')).TransactionsPage }),
          },
          {
            // 메뉴 화면. 목록 메뉴는 상세(자식)와 한 묶음이라 넓은 창에서 두 칸으로 그린다(`ListDetailLayout`).
            path: ':menuId',
            lazy: async () => ({ Component: (await import('@/pages/transactions')).TransactionDetailPage }),
            children: [
              {
                path: ':itemId',
                lazy: async () => ({ Component: (await import('@/pages/transactions')).TransactionItemPage }),
              },
              {
                // 거래 상세에서 여는 웹 영수증. 상세와 같은 묶음(형제 자식)이라 넓은 창에서 오른쪽 칸 안에서 열린다.
                // 앱이 직접 열 수는 없다(nav.open은 `/<tab>/<menuId>/<itemId>`까지): 늘 상세의 [매출전표]로 들어온다.
                path: ':itemId/receipt',
                lazy: async () => ({
                  Component: (await import('@/pages/transactions')).TransactionItemReceiptPage,
                }),
              },
            ],
          },
        ],
      },
      {
        path: 'settlement',
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import('@/pages/settlement')).SettlementPage }),
          },
          {
            path: ':menuId',
            lazy: async () => ({ Component: (await import('@/pages/settlement')).SettlementDetailPage }),
            children: [
              {
                path: ':itemId',
                lazy: async () => ({ Component: (await import('@/pages/settlement')).SettlementItemPage }),
              },
            ],
          },
        ],
      },
      {
        // 전체메뉴 탭 루트(메뉴 목록)가 메뉴 화면들의 목록 칸이다. 메뉴 화면과 그 안의 하위 화면은 모두 자식이라
        // 넓은 창에서 오른쪽 칸 안에서 열리고 왼쪽 목록은 다시 마운트되지 않는다(`MenuTabPage`). 주소는 그대로다.
        path: 'menu',
        lazy: async () => ({ Component: (await import('@/pages/menu')).MenuTabPage }),
        children: [
          { path: ':menuId', lazy: async () => ({ Component: (await import('@/pages/menu')).MenuDetailPage }) },
          {
            path: 'notices/:noticeId',
            lazy: async () => ({ Component: (await import('@/pages/menu')).NoticeDetailPage }),
          },
          {
            path: 'terms/:termsId',
            lazy: async () => ({ Component: (await import('@/pages/menu')).TermsDetailPage }),
          },
          {
            path: 'merchant-info/:mid',
            lazy: async () => ({ Component: (await import('@/pages/menu')).MerchantInfoDetailPage }),
          },
          {
            path: 'settlement-account/:mid',
            lazy: async () => ({ Component: (await import('@/pages/menu')).SettlementAccountDetailPage }),
          },
          {
            path: 'app-info/licenses',
            lazy: async () => ({ Component: (await import('@/pages/menu')).OpenSourceLicensesPage }),
          },
          {
            path: 'documents/:docType',
            lazy: async () => ({ Component: (await import('@/pages/menu')).DocumentIssuePage }),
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
                  lazy: async () => ({ Component: (await import('@/pages/preview')).PreviewIndexPage }),
                },
                {
                  path: 'structure',
                  lazy: async () => ({ Component: (await import('@/pages/preview')).PreviewStructurePage }),
                },
                {
                  path: ':screen',
                  lazy: async () => ({ Component: (await import('@/pages/preview')).PreviewScreenPage }),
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
  // 웹은 `/web/` 아래에서 서빙된다. 라우트·`location.pathname`·앱 메시지 경로는 접두 없는 라우트 경로다.
  router ??= createBrowserRouter(routes, { basename: routerBasename() })
  return router
}
