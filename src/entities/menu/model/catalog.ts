import {
  BadgePercent,
  CalendarClock,
  CircleHelp,
  CircleX,
  CreditCard,
  FileText,
  HandCoins,
  History,
  type LucideIcon,
  LogOut,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  ReceiptText,
  ScrollText,
  Send,
  Settings,
  Undo2,
  Wallet,
} from 'lucide-react'

import type { FeatureKey } from '@/entities/merchant'
import type { MessageKey } from '@/shared/i18n'

/**
 * 탭별 메뉴 정의(정적). DB·API로 받지 않으며 바꾸면 웹을 다시 배포한다.
 * 메뉴 추가·순서 변경은 이 파일만 고친다. 화면 라우트는 `/<tab>/<item id>`로 자동 연결된다.
 */
export const TABS = ['transactions', 'settlement', 'menu'] as const
export type TabId = (typeof TABS)[number]

type MenuItemBase = {
  /** URL 조각으로 쓰인다(`/<tab>/<id>`). kebab-case. */
  id: string
  titleKey: MessageKey
  icon: LucideIcon
}

export type PageMenuItem = MenuItemBase & {
  kind: 'page'
  /**
   * 이 항목이 따르는 가맹점 기능 상태(서버 값, `resolveAccountFeature`).
   * - notApplicable: 숨김(묶음이 비면 묶음 제목도 숨김)
   * - unavailable·suspended: 흐리게 + 배지("미사용"/"정지") + 안내 시트
   * 요청 기능에 딸린 발송 내역에도 같은 키를 둔다(요청이 숨으면 내역도 숨고, 막히면 함께 막힌다).
   * 없으면 늘 활성(거래내역·실패 내역처럼 기능과 무관한 조회).
   */
  requires?: FeatureKey
  /**
   * 메뉴 목록 대신 탭 첫 화면의 대시보드 카드가 이 항목을 대신 그린다(`'dashboard'`). 목록에서는 빠지고 경로는 그대로 쓴다.
   * 예: 거래내역은 "오늘 거래" 요약·최근 거래 카드가 입구다.
   */
  placement?: 'dashboard'
}

export type ActionMenuItem = MenuItemBase & {
  kind: 'action'
  action: 'openSettings' | 'signOut'
}

export type MenuItem = PageMenuItem | ActionMenuItem

export type MenuSection = {
  id: string
  /** 없으면 제목 없는 첫 묶음. */
  titleKey?: MessageKey
  items: MenuItem[]
}

export type TabMenu = {
  titleKey: MessageKey
  sections: MenuSection[]
}

export const MENU_CATALOG: Record<TabId, TabMenu> = {
  transactions: {
    titleKey: 'tab.transactions',
    sections: [
      {
        id: 'general',
        items: [
          // 거래 탭 첫 화면의 대시보드 카드(오늘 거래·최근 거래)가 입구다. 목록에는 그리지 않는다.
          {
            kind: 'page',
            id: 'history',
            titleKey: 'menu.transactionHistory',
            icon: ReceiptText,
            placement: 'dashboard',
          },
          // 거래내역의 필터로 합치지 않고 별도 메뉴로 둔다(결정됨, docs/pending-decisions.md).
          { kind: 'page', id: 'failed', titleKey: 'menu.failedTransactions', icon: CircleX },
          {
            kind: 'page',
            id: 'cancel-requests',
            titleKey: 'menu.cancelRequests',
            icon: Undo2,
            requires: 'cancelRequest',
          },
        ],
      },
      {
        // 단말기·키오스크 가맹점은 모두 notApplicable이라 묶음째 사라진다(정상 동작, references 15-3).
        id: 'payment-request',
        titleKey: 'section.paymentRequest',
        items: [
          {
            kind: 'page',
            id: 'sms-request',
            titleKey: 'menu.smsRequest',
            icon: MessageSquareText,
            requires: 'smsRequest',
          },
          { kind: 'page', id: 'sms-history', titleKey: 'menu.smsHistory', icon: History, requires: 'smsRequest' },
          {
            kind: 'page',
            id: 'kakao-request',
            titleKey: 'menu.kakaoRequest',
            icon: MessageCircle,
            requires: 'kakaoRequest',
          },
          { kind: 'page', id: 'kakao-history', titleKey: 'menu.kakaoHistory', icon: Send, requires: 'kakaoRequest' },
          // 키인 결제는 보류(결정됨): 화면은 준비 중 화면이고 메뉴 상태만 보여 준다.
          {
            kind: 'page',
            id: 'keyin-request',
            titleKey: 'menu.keyinRequest',
            icon: CreditCard,
            requires: 'keyinRequest',
          },
        ],
      },
      {
        id: 'cash-receipt',
        titleKey: 'section.cashReceipt',
        // 서버 상태를 따른다(결정됨): 간편결제(payment_type 6)만 available, 나머지는 숨김.
        items: [
          {
            kind: 'page',
            id: 'cash-receipts',
            titleKey: 'menu.cashReceiptHistory',
            icon: FileText,
            requires: 'cashReceipt',
          },
        ],
      },
    ],
  },
  settlement: {
    titleKey: 'tab.settlement',
    sections: [
      {
        id: 'general',
        items: [
          // 정산 내역은 필수 항목이라 늘 맨 위.
          { kind: 'page', id: 'history', titleKey: 'menu.settlementHistory', icon: Wallet },
          { kind: 'page', id: 'prepayments', titleKey: 'menu.prepayments', icon: HandCoins },
          { kind: 'page', id: 'deposit-report', titleKey: 'menu.depositReport', icon: CalendarClock },
          { kind: 'page', id: 'vat-report', titleKey: 'menu.vatReport', icon: BadgePercent },
        ],
      },
    ],
  },
  menu: {
    titleKey: 'tab.menu',
    sections: [
      {
        id: 'support',
        titleKey: 'section.support',
        items: [
          { kind: 'page', id: 'notices', titleKey: 'menu.notices', icon: Megaphone },
          { kind: 'page', id: 'faq', titleKey: 'menu.faq', icon: CircleHelp },
          { kind: 'page', id: 'terms', titleKey: 'menu.terms', icon: ScrollText },
        ],
      },
      {
        id: 'account',
        titleKey: 'section.account',
        items: [
          { kind: 'action', id: 'settings', titleKey: 'menu.settings', icon: Settings, action: 'openSettings' },
          { kind: 'action', id: 'sign-out', titleKey: 'menu.signOut', icon: LogOut, action: 'signOut' },
        ],
      },
    ],
  },
}

export const tabRootPath = (tab: TabId) => `/${tab}`
export const menuItemPath = (tab: TabId, item: PageMenuItem) => `/${tab}/${item.id}`

export function findPageMenuItem(tab: TabId, id: string | undefined): PageMenuItem | null {
  if (!id) return null
  for (const section of MENU_CATALOG[tab].sections) {
    for (const item of section.items) {
      if (item.kind === 'page' && item.id === id) return item
    }
  }
  return null
}

/** 경로의 첫 조각으로 어느 탭인지 찾는다(탭 재선택 시 루트로 돌아갈 때). */
export function tabOfPath(pathname: string): TabId | null {
  const first = pathname.split('/')[1]
  return TABS.find((tab) => tab === first) ?? null
}
