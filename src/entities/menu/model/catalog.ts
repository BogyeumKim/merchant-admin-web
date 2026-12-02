import {
  BadgePercent,
  CalendarClock,
  CircleHelp,
  CircleX,
  CreditCard,
  FileText,
  Fingerprint,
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
  Store,
  Undo2,
  Wallet,
} from 'lucide-react'

import type { FeatureKey } from '@/entities/merchant'
import { env } from '@/shared/config/env'
import type { MessageKey } from '@/shared/i18n'

import type { AppStatusSource } from './app-status'

/**
 * 탭별 메뉴 정의(정적). DB·API로 받지 않으며 바꾸면 웹을 다시 배포한다.
 * 메뉴 추가·순서 변경은 이 파일만 고친다. 화면 라우트는 `/<tab>/<item id>`로 자동 연결된다.
 * 메뉴 목록은 데이터를 조회하지 않는다: 정적 카탈로그 + 기능 상태만으로 그린다(건수·"N곳" 같은 문구를 두지 않는다).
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
   * 이 항목이 따르는 가맹점 기능 상태(계정 범위 데이터의 계정 전체 기준 값).
   * 쓸 수 없어도(unavailable·suspended·notApplicable) 숨기지 않는다: 아이콘만 흐리게 + 부제 줄 배지·이유 + 이유 시트.
   * 요청 기능에 딸린 발송 내역에도 같은 키를 둔다(요청이 막히면 내역도 함께 막힌다).
   * 없으면 늘 사용 가능(거래내역·실패 내역처럼 기능과 무관한 조회).
   */
  requires?: FeatureKey
}

export type ActionMenuItem = MenuItemBase & {
  kind: 'action'
  action: 'openBiometric' | 'openSettings' | 'signOut'
  /**
   * 부제 줄에 보여 줄 앱 상태(앱이 `prefs`로 알려 주는 표시 전용 값). 값을 모르면 부제 없이 그린다.
   * 누름 동작·흐림과 무관하다: 앱 화면이 모든 상태를 맡는다.
   */
  appStatus?: AppStatusSource
}

/**
 * 앱 밖으로 나가는 링크(카카오톡 상담 등). 일반 `<a href>`(target 없음)로 이동하고 앱 WebView가 외부(카카오톡·브라우저)로 연다.
 * 주소는 설정값에서 온다. `href`가 `null`(설정 없음·허용하지 않는 주소)이면 행을 숨기지 않고 비활성 안내로 그린다.
 */
export type ExternalMenuItem = MenuItemBase & {
  kind: 'external'
  href: string | null
}

export type MenuItem = PageMenuItem | ActionMenuItem | ExternalMenuItem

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
    // 시안(`src/features/preview/screens/transactions-screen.tsx`)과 같은 세 묶음. 묶음은 비지 않는다(막힌 행도 그린다).
    sections: [
      {
        id: 'inquiry',
        titleKey: 'section.inquiry',
        items: [
          { kind: 'page', id: 'history', titleKey: 'menu.transactionHistory', icon: ReceiptText },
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
          {
            kind: 'page',
            id: 'kakao-request',
            titleKey: 'menu.kakaoRequest',
            icon: MessageCircle,
            requires: 'kakaoRequest',
          },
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
        id: 'sent-history',
        titleKey: 'section.sentHistory',
        items: [
          { kind: 'page', id: 'sms-history', titleKey: 'menu.smsHistory', icon: History, requires: 'smsRequest' },
          { kind: 'page', id: 'kakao-history', titleKey: 'menu.kakaoHistory', icon: Send, requires: 'kakaoRequest' },
          // 현금영수증은 간편결제(payment_type 6)만 사용, 나머지는 "이용 불가".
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
    // 시안(`src/features/preview/screens/menu-screen.tsx`): 가맹점 → 고객지원 → 계정.
    sections: [
      {
        id: 'merchant',
        titleKey: 'section.merchant',
        items: [
          // 앱 홈 "내 가맹점" 카드가 `nav.open`으로 이 경로(`/menu/merchant-info`)를 연다. id를 바꾸면 앱도 고쳐야 한다.
          { kind: 'page', id: 'merchant-info', titleKey: 'menu.merchantInfo', icon: Store },
        ],
      },
      {
        id: 'support',
        titleKey: 'section.support',
        items: [
          { kind: 'page', id: 'notices', titleKey: 'menu.notices', icon: Megaphone },
          { kind: 'page', id: 'faq', titleKey: 'menu.faq', icon: CircleHelp },
          { kind: 'page', id: 'terms', titleKey: 'menu.terms', icon: ScrollText },
          {
            kind: 'external',
            id: 'kakao-channel',
            titleKey: 'menu.kakaoChannel',
            icon: MessageCircle,
            href: env.kakaoChannelUrl,
          },
        ],
      },
      {
        id: 'account',
        titleKey: 'section.account',
        items: [
          {
            kind: 'action',
            id: 'biometric',
            titleKey: 'menu.biometric',
            icon: Fingerprint,
            action: 'openBiometric',
            appStatus: 'biometric',
          },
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
