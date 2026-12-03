import type { ComponentType } from 'react'
import { useParams } from 'react-router'

import { MenuPlaceholderPage } from '@/entities/menu'

import { DepositReportPage } from './deposit-report-page'
import { PayoutHoldsPage } from './payout-holds-page'
import { PrepaymentsPage } from './prepayments-page'
import { SettlementCalendarPage } from './settlement-calendar-page'
import { SettlementHistoryPage } from './settlement-history-page'
import { VatReportPage } from './vat-report-page'

/** 메뉴 id → 전용 화면. 화면이 생기면 한 줄씩 더한다. 없는 id는 준비 중 화면. */
const PAGES: Partial<Record<string, ComponentType>> = {
  history: SettlementHistoryPage,
  calendar: SettlementCalendarPage,
  'payout-holds': PayoutHoldsPage,
  prepayments: PrepaymentsPage,
  'deposit-report': DepositReportPage,
  'vat-report': VatReportPage,
}

/** `/settlement/:menuId`. */
export function SettlementDetailPage() {
  const { menuId } = useParams()
  const Screen = menuId ? PAGES[menuId] : undefined
  if (Screen) return <Screen />
  return <MenuPlaceholderPage tab="settlement" itemId={menuId} />
}
