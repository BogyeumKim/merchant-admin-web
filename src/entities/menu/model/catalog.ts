import {
  BadgePercent,
  CalendarClock,
  CircleHelp,
  CircleX,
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

import type { MerchantFeature } from '@/entities/merchant'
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
   * 이 기능이 꺼진 계정은 흐리게 + "미사용" 배지 + 안내 시트. 요청 기능이 꺼지면 그 기능의 발송 내역도 함께 막는다
   * (문자·카카오톡 내역에도 둔다). 연결된 기능 플래그가 없는 항목(현금영수증 발행 내역 등)은 늘 활성.
   */
  requires?: MerchantFeature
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
          { kind: 'page', id: 'history', titleKey: 'menu.transactionHistory', icon: ReceiptText },
          // 거래내역의 필터로 합치지 않고 별도 메뉴로 둔다(결정됨, docs/pending-decisions.md).
          { kind: 'page', id: 'failed', titleKey: 'menu.failedTransactions', icon: CircleX },
          { kind: 'page', id: 'cancel-requests', titleKey: 'menu.cancelRequests', icon: Undo2 },
        ],
      },
      {
        id: 'sms',
        titleKey: 'section.sms',
        items: [
          { kind: 'page', id: 'sms-request', titleKey: 'menu.smsRequest', icon: MessageSquareText, requires: 'sms' },
          { kind: 'page', id: 'sms-history', titleKey: 'menu.smsHistory', icon: History, requires: 'sms' },
        ],
      },
      {
        id: 'kakao',
        titleKey: 'section.kakao',
        items: [
          { kind: 'page', id: 'kakao-request', titleKey: 'menu.kakaoRequest', icon: MessageCircle, requires: 'kakao' },
          { kind: 'page', id: 'kakao-history', titleKey: 'menu.kakaoHistory', icon: Send, requires: 'kakao' },
        ],
      },
      {
        id: 'cash-receipt',
        titleKey: 'section.cashReceipt',
        items: [{ kind: 'page', id: 'cash-receipts', titleKey: 'menu.cashReceiptHistory', icon: FileText }],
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
