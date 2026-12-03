import type { ComponentType } from 'react'
import { useOutlet, useParams } from 'react-router'

import { MenuPlaceholderPage } from '@/entities/menu'
import { ListDetailLayout } from '@/shared/ui/list-detail'

import { DepositReportPage } from './deposit-report-page'
import { PayoutHoldsPage } from './payout-holds-page'
import { PrepaymentDetailPage } from './prepayment-detail-page'
import { PrepaymentsPage } from './prepayments-page'
import { SettlementCalendarPage } from './settlement-calendar-page'
import { SettlementHistoryDetailPage } from './settlement-history-detail-page'
import { SettlementHistoryPage } from './settlement-history-page'
import { VatReportPage } from './vat-report-page'

type ListDetailScreens = { List: ComponentType; Detail: ComponentType<{ id: string }> }

/** 목록 → 항목 상세가 있는 메뉴. 넓은 창에서는 두 칸(`ListDetailLayout`). 상세 주소는 `/settlement/<menuId>/<itemId>`. */
const LIST_DETAIL: Partial<Record<string, ListDetailScreens>> = {
  history: { List: SettlementHistoryPage, Detail: SettlementHistoryDetailPage },
  prepayments: { List: PrepaymentsPage, Detail: PrepaymentDetailPage },
}

/** 메뉴 id → 전용 화면(상세 없음). 화면이 생기면 한 줄씩 더한다. 없는 id는 준비 중 화면. */
const PAGES: Partial<Record<string, ComponentType>> = {
  calendar: SettlementCalendarPage,
  'payout-holds': PayoutHoldsPage,
  'deposit-report': DepositReportPage,
  'vat-report': VatReportPage,
}

/** `/settlement/:menuId`(자식 `:itemId`). */
export function SettlementDetailPage() {
  const { menuId } = useParams()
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
  const Screen = menuId ? PAGES[menuId] : undefined
  if (Screen) return <Screen />
  return <MenuPlaceholderPage tab="settlement" itemId={menuId} />
}

/** `/settlement/:menuId/:itemId`: 메뉴 안 항목 하나의 상세(위 화면의 자식). `key`로 id가 바뀌면 화면 상태를 새로 시작한다. */
export function SettlementItemPage() {
  const { menuId, itemId = '' } = useParams()
  const Detail = menuId ? LIST_DETAIL[menuId]?.Detail : undefined
  if (Detail) return <Detail key={itemId} id={itemId} />
  return <MenuPlaceholderPage tab="settlement" itemId={undefined} />
}
