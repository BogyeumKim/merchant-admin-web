import {
  BadgePercent,
  CalendarClock,
  CalendarDays,
  ChartColumn,
  CircleHelp,
  CirclePause,
  CircleX,
  CreditCard,
  FileText,
  Files,
  HandCoins,
  History,
  Info,
  Landmark,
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

/**
 * 액션 메뉴가 하는 일. `opensScreen`이면 누른 뒤 다른 화면(앱 네이티브 화면 포함)으로 들어가므로 행에 화살표(>)를 단다
 * (iOS·Android 목록 관례: 화살표 = 다음 화면). 로그아웃처럼 그 자리에서 끝나는 동작은 화살표가 없다.
 * 항목 id가 아니라 동작에 붙여 두면 같은 동작을 다른 묶음에 놓아도 모양이 같다.
 */
export const MENU_ACTIONS = {
  openSettings: { opensScreen: true },
  signOut: { opensScreen: false },
} as const satisfies Record<string, { opensScreen: boolean }>

export type MenuAction = keyof typeof MENU_ACTIONS

export type ActionMenuItem = MenuItemBase & {
  kind: 'action'
  action: MenuAction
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

/**
 * 탭 루트 묶음 배치. 넓은 화면에서만 차이가 난다(폰·큰 글씨는 둘 다 1칸).
 * - `grid`: 묶음이 여럿이고 크기가 비슷한 대시보드형. 펼친 폴더블에서 2칸(`CardGrid`).
 * - `list`: 묶음이 적거나 크기가 고르지 않은 메뉴·설정형. 넓어도 읽기 폭 한 열(Android 적응형 레이아웃
 *   "콘텐츠에 최대 폭", 12L 설정 화면과 같은 방식). 2칸이면 1·4·2줄 묶음 사이에 빈칸이 생긴다.
 */
export type TabMenuLayout = 'grid' | 'list'

export type TabMenu = {
  titleKey: MessageKey
  layout: TabMenuLayout
  sections: MenuSection[]
}

export const MENU_CATALOG: Record<TabId, TabMenu> = {
  transactions: {
    titleKey: 'tab.transactions',
    layout: 'grid',
    // 시안(`src/features/preview/screens/transactions-screen.tsx`)의 세 묶음 + 리포트. 넓은 화면 2칸에서 2×2로 맞는다.
    // 묶음은 비지 않는다(막힌 행도 그린다).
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
      // 차트 메뉴(거래 데이터 집계). 새 리포트는 이 묶음에 `<name>-report` 항목을 더하고 화면은 `shared/ui/chart`로 조립한다.
      // 기능 상태와 무관한 조회라 `requires`가 없다(모든 계정이 같은 메뉴를 본다).
      {
        id: 'reports',
        titleKey: 'section.reports',
        items: [
          // 앱이 이 경로(`/transactions/sales-report`)로 바로 연다. id를 바꾸면 앱도 고쳐야 한다.
          { kind: 'page', id: 'sales-report', titleKey: 'menu.salesReport', icon: ChartColumn },
        ],
      },
    ],
  },
  settlement: {
    titleKey: 'tab.settlement',
    layout: 'list',
    // 두 묶음: 돈이 들어오는 흐름(입금) / 기간 단위로 모아 보는 자료(리포트·신고).
    sections: [
      {
        id: 'deposit',
        titleKey: 'section.deposit',
        items: [
          // 정산 내역은 필수 항목이라 늘 맨 위.
          { kind: 'page', id: 'history', titleKey: 'menu.settlementHistory', icon: Wallet },
          // 앱 딥링크(`nav.open`)가 `/settlement/calendar`·`/settlement/payout-holds`를 연다. id를 바꾸면 앱도 고쳐야 한다.
          { kind: 'page', id: 'calendar', titleKey: 'menu.settlementCalendar', icon: CalendarDays },
          { kind: 'page', id: 'payout-holds', titleKey: 'menu.payoutHolds', icon: CirclePause },
          { kind: 'page', id: 'prepayments', titleKey: 'menu.prepayments', icon: HandCoins },
        ],
      },
      {
        id: 'report',
        titleKey: 'section.settlementReport',
        items: [
          { kind: 'page', id: 'deposit-report', titleKey: 'menu.depositReport', icon: CalendarClock },
          { kind: 'page', id: 'vat-report', titleKey: 'menu.vatReport', icon: BadgePercent },
        ],
      },
    ],
  },
  menu: {
    titleKey: 'tab.menu',
    layout: 'list',
    // 시안(`src/features/preview/screens/menu-screen.tsx`): 가맹점 → 고객지원 → 계정.
    sections: [
      {
        id: 'merchant',
        titleKey: 'section.merchant',
        items: [
          // 앱 홈 "내 가맹점" 카드가 `nav.open`으로 이 경로(`/menu/merchant-info`)를 연다. id를 바꾸면 앱도 고쳐야 한다.
          { kind: 'page', id: 'merchant-info', titleKey: 'menu.merchantInfo', icon: Store },
          // 계좌·수수료는 보기 전용(변경은 고객센터). 가맹점마다 달라 가맹점 정보와 같은 틀(1곳 바로, 여러 곳 목록)을 쓴다.
          { kind: 'page', id: 'settlement-account', titleKey: 'menu.settlementAccount', icon: Landmark },
          // 서류 하나짜리 묶음을 따로 만들지 않고 가맹점 묶음에 둔다(서류는 가맹점 단위 증빙).
          { kind: 'page', id: 'documents', titleKey: 'menu.documents', icon: Files },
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
          { kind: 'action', id: 'settings', titleKey: 'menu.settings', icon: Settings, action: 'openSettings' },
          // 웹 버전·오픈소스 고지. 앱 버전·알림 설정은 앱 네이티브 설정에 있다(웹에 두지 않는다).
          { kind: 'page', id: 'app-info', titleKey: 'menu.appInfo', icon: Info },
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
