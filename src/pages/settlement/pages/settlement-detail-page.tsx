import { lazy, Suspense, type ComponentType } from 'react'
import { Navigate, useLocation, useOutlet, useParams } from 'react-router'

import { MENU_CATALOG, MenuItemGate, MenuPlaceholderPage, resolveNavPath } from '@/entities/menu'
import { ListDetailLayout } from '@/shared/ui/list-detail'

import { PayoutHoldsPage } from './payout-holds-page'
import { PrepaymentDetailPage } from './prepayment-detail-page'
import { PrepaymentsPage } from './prepayments-page'
import { SettlementHistoryDetailPage } from './settlement-history-detail-page'
import { SettlementHistoryPage } from './settlement-history-page'
import { VatReportPage } from './vat-report-page'

/**
 * 입금 리포트는 차트 라이브러리(recharts)를 써서 따로 받는다: 정산 탭 첫 화면·다른 메뉴는 차트 코드를 받지 않는다.
 * 메뉴 이동은 전환(transition)이라 받는 동안 이전 화면이 남고, 주소로 바로 열 때만 잠깐 빈 화면이다.
 */
const DepositReportPage = lazy(() =>
  import('./deposit-report-page').then((module) => ({ default: module.DepositReportPage })),
)

type ListDetailScreens = { List: ComponentType; Detail: ComponentType<{ id: string }> }

/**
 * 목록 → 항목 상세가 있는 메뉴. 넓은 창에서는 두 칸(`ListDetailLayout`). 상세 주소는 `/settlement/<menuId>/<itemId>`.
 * 정산 내역(`history`)은 정산 달력을 합친 화면이다. 옛 주소 `/settlement/calendar`는 카탈로그 별칭으로 여기에 온다.
 * 미입금·지급보류(`payout-holds`)의 줄은 멈춘 정산 한 건이라 상세는 정산 상세 그대로다(`/settlement/payout-holds/<정산 id>`).
 */
const LIST_DETAIL: Partial<Record<string, ListDetailScreens>> = {
  history: { List: SettlementHistoryPage, Detail: SettlementHistoryDetailPage },
  'payout-holds': { List: PayoutHoldsPage, Detail: SettlementHistoryDetailPage },
  prepayments: { List: PrepaymentsPage, Detail: PrepaymentDetailPage },
}

/** 메뉴 id → 전용 화면(상세 없음). 화면이 생기면 한 줄씩 더한다. 없는 id는 준비 중 화면. */
const PAGES: Partial<Record<string, ComponentType>> = {
  'deposit-report': DepositReportPage,
  'vat-report': VatReportPage,
}

/** 주소의 메뉴 id → 카탈로그의 지금 메뉴 id(별칭이면 바뀐 id). 모르는 id면 `undefined`(준비 중 화면이 그린다). */
function canonicalMenuId(menuId: string): string | undefined {
  return resolveNavPath(`/settlement/${menuId}`, 'settlement', MENU_CATALOG)?.split('/')[2]
}

/** `/settlement/:menuId`(자식 `:itemId`). 카탈로그 조건(선지급은 계정 권한)으로 한 번 감싼다(상세 포함). */
export function SettlementDetailPage() {
  const { menuId } = useParams()
  return (
    <MenuItemGate tab="settlement" menuId={menuId}>
      <MenuScreen />
    </MenuItemGate>
  )
}

function MenuScreen() {
  const { menuId, itemId } = useParams()
  const location = useLocation()
  const item = useOutlet()
  // 합쳐서 없어진 메뉴의 옛 주소(브라우저 기록에 남은 `/settlement/calendar` 등)는 지금 메뉴 주소로 바꾼다.
  // 별칭 표는 `nav.open`과 같은 함수(`resolveNavPath`) 하나로만 읽는다. 항목 id와 목록 조건(쿼리)은 그대로 둔다.
  const canonical = menuId ? canonicalMenuId(menuId) : undefined
  if (menuId && canonical && canonical !== menuId) {
    const pathname = ['/settlement', canonical, itemId].filter((segment) => segment !== undefined).join('/')
    return <Navigate replace to={{ pathname, search: location.search }} />
  }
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
  const Screen = menuId ? PAGES[menuId] : undefined
  if (Screen) {
    return (
      <Suspense fallback={null}>
        <Screen />
      </Suspense>
    )
  }
  return <MenuPlaceholderPage tab="settlement" itemId={menuId} />
}

/** `/settlement/:menuId/:itemId`: 메뉴 안 항목 하나의 상세(위 화면의 자식). `key`로 id가 바뀌면 화면 상태를 새로 시작한다. */
export function SettlementItemPage() {
  const { menuId, itemId = '' } = useParams()
  const Detail = menuId ? LIST_DETAIL[menuId]?.Detail : undefined
  if (Detail) return <Detail key={itemId} id={itemId} />
  return <MenuPlaceholderPage tab="settlement" itemId={undefined} />
}
