import {
  BadgePercent,
  Banknote,
  Bell,
  BookText,
  CalendarClock,
  ChartPie,
  CircleArrowLeft,
  CircleHelp,
  CirclePause,
  CircleX,
  CreditCard,
  FileText,
  FolderOpen,
  History,
  Info,
  type LucideIcon,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  ReceiptText,
  Send,
  Settings,
  SquareArrowRight,
  Store,
  University,
  WalletMinimal,
} from 'lucide-react'

import type { AccountPermission, FeatureKey } from '@/entities/merchant'
import { env } from '@/shared/config/env'
import type { MessageKey } from '@/shared/i18n'
import type { IconBadgeTone } from '@/shared/ui/icon-badge'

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
  /**
   * 아이콘 범주색(앱 `colors.ts`·홈 바로가기와 같은 기준). 세 레퍼런스 앱(토스·SOL·당근) 모두 메뉴·서비스 아이콘은 다색,
   * 이동·도구·설정 목록은 무채색이라 같은 규칙을 쓴다. 생략하면 무채색.
   * - violet: 결제·결제 요청·취소 요청(거래 탭 조회·발송 내역·매출 리포트도 결제 데이터라 여기)
   * - indigo: 정산·입금·선지급
   * - teal: 세금·부가세·현금영수증·서류
   * - amber: 공지
   * - green: 혜택(지금 해당 메뉴 없음)
   * 막힌 메뉴는 tone과 상관없이 아이콘만 흐린 무채색이 된다(`IconBadge muted`: 범주색이 남으면 쓸 수 있어 보인다).
   */
  tone?: IconBadgeTone
  /**
   * 회색 키워드 요약(토스 전체 탭 "자동이체 · 더치페이"). 토큰마다 키 하나라 `MetaLine`이 토큰 단위로 줄바꿈하고,
   * 메뉴 검색도 제목과 함께 이 글자에서 찾는다. 제목만으로 안이 드러나지 않는 항목에만 둔다(거래·정산 메뉴 대부분은
   * 제목이 곧 화면이라 두지 않는다). 정적 글자만: 건수·"N곳" 같은 데이터 문구는 넣지 않는다.
   */
  keywords?: readonly MessageKey[]
}

export type PageMenuItem = MenuItemBase & {
  kind: 'page'
  /**
   * 이 항목이 따르는 가맹점 기능 상태(계정 범위 데이터의 계정 전체 기준 값).
   * 쓸 수 없어도(unavailable·suspended·notApplicable) 숨기지 않는다: 아이콘만 흐리게 + 부제 줄 배지·이유 + 이유 시트.
   * 요청 기능에 딸린 발송 내역에도 같은 키를 둔다(기능이 꺼지면 내역도 함께 막힌다).
   * 없으면 늘 사용 가능(거래내역·실패 내역처럼 기능과 무관한 조회).
   */
  requires?: FeatureKey
  /**
   * 계정 권한(서버 값, 결제 요청·선지급). 계정이 쓸 수 없으면 메뉴에서 빼고, 주소로 열면 안내 화면이다(`MenuItemGate`).
   * 서버 값만 바뀌면 웹 배포 없이 다시 보인다.
   */
  permission?: AccountPermission
  /**
   * 예전 메뉴 id(없어진 메뉴를 합친 화면). 앱이 아직 여는 옛 주소 `/<tab>/<alias>[/<itemId>]`를 `resolveNavPath`가
   * `/<tab>/<id>[/<itemId>]`로 바꿔 연다. 화면 라우트·메뉴 목록에는 나오지 않는다.
   */
  aliases?: readonly string[]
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
 * 탭 루트 묶음 배치. 넓은 화면에서만 차이가 난다(폰은 둘 다 1칸).
 * - `grid`: 기능 메뉴를 카드 묶음으로 모은 대시보드형(거래·정산). 펼친 폴더블에서 2칸(`CardGrid`).
 * - `list`: 크기가 고르지 않은 메뉴·설정형(전체메뉴). 늘 한 열(`SectionColumn`). 2칸이면 1·4·2줄 묶음 사이에 빈칸이 생긴다.
 *   폭은 따로 묶지 않는다: 한 칸 창은 다른 탭처럼 폭을 채우고, 넓은 창은 목록·상세 두 칸이라 목록 칸이 읽기 폭이다.
 * 두 배치 모두 `Page` 폭 상한·왼쪽 끝이 같다(탭을 옮겨도 제목·카드가 같은 자리, 2026-12-07 기기 점검).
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
    // 시안(`src/pages/preview/screens/transactions-screen.tsx`)의 세 묶음 + 리포트. 넓은 화면 2칸에서 2×2로 맞는다.
    // 결제 받기 묶음은 계정이 결제 요청을 쓸 수 없으면 통째로 빠진다(`permission`).
    sections: [
      {
        id: 'inquiry',
        titleKey: 'section.inquiry',
        // 조회 메뉴는 결제(승인·취소) 기록이라 violet. 실패 내역만 앱(홈 결제 실패 배지)과 같이 danger로 둔다(2026-12-07 기기 점검):
        // 실패·오류 메뉴에만 쓰므로 목록에 빨강은 이 한 줄이다.
        items: [
          { kind: 'page', id: 'history', titleKey: 'menu.transactionHistory', icon: ReceiptText, tone: 'violet' },
          // 거래내역의 필터로 합치지 않고 별도 메뉴로 둔다(결정됨, docs/pending-decisions.md).
          { kind: 'page', id: 'failed', titleKey: 'menu.failedTransactions', icon: CircleX, tone: 'danger' },
          {
            kind: 'page',
            id: 'cancel-requests',
            titleKey: 'menu.cancelRequests',
            icon: CircleArrowLeft,
            tone: 'violet',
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
            tone: 'violet',
            requires: 'smsRequest',
            permission: 'paymentRequestAllowed',
          },
          {
            kind: 'page',
            id: 'kakao-request',
            titleKey: 'menu.kakaoRequest',
            icon: MessageCircle,
            tone: 'violet',
            requires: 'kakaoRequest',
            permission: 'paymentRequestAllowed',
          },
          // 키인 결제는 보류(결정됨): 화면은 준비 중 화면이고 메뉴 상태만 보여 준다.
          {
            kind: 'page',
            id: 'keyin-request',
            titleKey: 'menu.keyinRequest',
            icon: CreditCard,
            tone: 'violet',
            requires: 'keyinRequest',
            permission: 'paymentRequestAllowed',
          },
        ],
      },
      {
        id: 'sent-history',
        titleKey: 'section.sentHistory',
        // 문자·카카오톡 발송 내역은 결제 요청의 기록이라 violet, 현금영수증은 teal.
        items: [
          {
            kind: 'page',
            id: 'sms-history',
            titleKey: 'menu.smsHistory',
            icon: History,
            tone: 'violet',
            requires: 'smsRequest',
            permission: 'paymentRequestAllowed',
          },
          {
            kind: 'page',
            id: 'kakao-history',
            titleKey: 'menu.kakaoHistory',
            icon: Send,
            tone: 'violet',
            requires: 'kakaoRequest',
            permission: 'paymentRequestAllowed',
          },
          // 현금영수증은 간편결제(payment_type 6)만 사용, 나머지는 "이용 불가".
          {
            kind: 'page',
            id: 'cash-receipts',
            titleKey: 'menu.cashReceiptHistory',
            icon: FileText,
            tone: 'teal',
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
          // 매출(결제 합계) 집계라 violet. 제목만으로는 무엇을 보여 주는지 몰라 키워드를 둔다.
          {
            kind: 'page',
            id: 'sales-report',
            titleKey: 'menu.salesReport',
            icon: ChartPie,
            tone: 'violet',
            keywords: ['menuKeyword.byHour', 'menuKeyword.byWeekday'],
          },
        ],
      },
    ],
  },
  settlement: {
    titleKey: 'tab.settlement',
    // 입금(3줄)·리포트(2줄) 두 카드 묶음이라 대시보드형. 거래 탭과 같은 격자라 펼친 폴더블에서 두 탭 틀이 같다.
    layout: 'grid',
    // 두 묶음: 돈이 들어오는 흐름(입금) / 기간 단위로 모아 보는 자료(리포트·신고).
    sections: [
      {
        id: 'deposit',
        titleKey: 'section.deposit',
        items: [
          // 정산 내역은 필수 항목이라 늘 맨 위. 정산 달력을 합친 화면이다(2026-12-06): 앱 딥링크가 여는 옛 주소
          // `/settlement/calendar`는 별칭으로 이 화면에 온다. 달력이 메뉴 이름에 없어 키워드로 알린다(메뉴 검색도 찾는다).
          {
            kind: 'page',
            id: 'history',
            titleKey: 'menu.settlementHistory',
            icon: WalletMinimal,
            tone: 'indigo',
            aliases: ['calendar'],
            keywords: ['menuKeyword.depositCalendar', 'menuKeyword.scheduledDeposits'],
          },
          // 앱 딥링크(`nav.open`)가 `/settlement/payout-holds`를 연다. id를 바꾸면 앱도 고쳐야 한다.
          { kind: 'page', id: 'payout-holds', titleKey: 'menu.payoutHolds', icon: CirclePause, tone: 'indigo' },
          {
            kind: 'page',
            id: 'prepayments',
            titleKey: 'menu.prepayments',
            icon: Banknote,
            tone: 'indigo',
            permission: 'prepayAllowed',
          },
        ],
      },
      {
        id: 'report',
        titleKey: 'section.settlementReport',
        // 입금 리포트는 정산(indigo), 부가세 신고 자료는 세금(teal).
        items: [
          { kind: 'page', id: 'deposit-report', titleKey: 'menu.depositReport', icon: CalendarClock, tone: 'indigo' },
          { kind: 'page', id: 'vat-report', titleKey: 'menu.vatReport', icon: BadgePercent, tone: 'teal' },
        ],
      },
    ],
  },
  menu: {
    titleKey: 'tab.menu',
    layout: 'list',
    // 시안(`src/pages/preview/screens/menu-screen.tsx`): 가맹점 → 고객지원 → 계정.
    sections: [
      {
        id: 'merchant',
        titleKey: 'section.merchant',
        items: [
          // 앱 홈 "내 가맹점" 카드가 `nav.open`으로 이 경로(`/menu/merchant-info`)를 연다. id를 바꾸면 앱도 고쳐야 한다.
          // 가맹점 정보는 맞는 범주가 없다: 담긴 내용(결제 유형·결제 서비스 상태)이 결제라 가장 가까운 violet.
          {
            kind: 'page',
            id: 'merchant-info',
            titleKey: 'menu.merchantInfo',
            icon: Store,
            tone: 'violet',
            keywords: ['menuKeyword.paymentType', 'menuKeyword.paymentServices'],
          },
          // 계좌·수수료는 보기 전용(변경은 고객센터). 가맹점마다 달라 가맹점 정보와 같은 틀(1곳 바로, 여러 곳 목록)을 쓴다.
          // 정산받는 계좌라 indigo.
          {
            kind: 'page',
            id: 'settlement-account',
            titleKey: 'menu.settlementAccount',
            icon: University,
            tone: 'indigo',
            keywords: ['menuKeyword.settlementCycle', 'menuKeyword.feeRates'],
          },
          // 서류 하나짜리 묶음을 따로 만들지 않고 가맹점 묶음에 둔다(서류는 가맹점 단위 증빙).
          {
            kind: 'page',
            id: 'documents',
            titleKey: 'menu.documents',
            icon: FolderOpen,
            tone: 'teal',
            keywords: [
              'menuKeyword.salesSlip',
              'menuKeyword.settlementStatement',
              'menuKeyword.transactionConfirmation',
            ],
          },
        ],
      },
      {
        id: 'support',
        titleKey: 'section.support',
        // 아이콘 색 규칙(2026-12-06 사용자 지적으로 다시 나눔): 받아 보는 내용·서비스(알림·공지·질문·카카오톡 상담)는 범주색,
        // 약관은 법적 정보라 설정 목록처럼 무채색(토스도 약관을 설정의 "법적 정보"에 둔다).
        items: [
          // 알림함. 앱 홈의 종 아이콘이 `nav.open`으로 이 경로(`/menu/notifications`)를 연다. id를 바꾸면 앱도 고쳐야 한다.
          // 카탈로그에 숨김 장치가 없어(허용 경로도 카탈로그에서 나온다) 목록에도 보인다. 공지 바로 위: 둘 다 "받은 소식".
          // 받은 소식을 모아 보는 콘텐츠라 범주색. 바로 아래 공지(amber)와 나란히 같은 색이면 두 줄이 갈라져 보이지 않아 green.
          { kind: 'page', id: 'notifications', titleKey: 'menu.notifications', icon: Bell, tone: 'green' },
          { kind: 'page', id: 'notices', titleKey: 'menu.notices', icon: Megaphone, tone: 'amber' },
          {
            kind: 'page',
            id: 'faq',
            titleKey: 'menu.faq',
            icon: CircleHelp,
            // 도움말 글 모음(콘텐츠)이라 범주색. 위아래 green·amber와 갈리는 indigo.
            tone: 'indigo',
            keywords: ['menuKeyword.payment', 'menuKeyword.settlement', 'menuKeyword.cashReceipt'],
          },
          { kind: 'page', id: 'terms', titleKey: 'menu.terms', icon: BookText },
          {
            kind: 'external',
            id: 'kakao-channel',
            titleKey: 'menu.kakaoChannel',
            icon: MessageCircle,
            // 상담 서비스(외부)라 범주색. 카카오톡 노란 말풍선과 가까운 amber.
            tone: 'amber',
            href: env.kakaoChannelUrl,
          },
        ],
      },
      {
        id: 'account',
        titleKey: 'section.account',
        // 설정형 묶음이라 무채색. 순서는 앱 설정과 같은 흐름: 설정(알림·계정·보안·일반) → 앱 정보 → 로그아웃.
        items: [
          {
            kind: 'action',
            id: 'settings',
            titleKey: 'menu.settings',
            icon: Settings,
            action: 'openSettings',
            // 앱 네이티브 설정 화면의 묶음 순서(알림 → 계정 → 보안 → 일반).
            keywords: [
              'menuKeyword.notifications',
              'menuKeyword.password',
              'menuKeyword.biometric',
              'menuKeyword.language',
            ],
          },
          // 웹 버전·오픈소스 고지. 앱 버전·알림 설정은 앱 네이티브 설정에 있다(웹에 두지 않는다).
          {
            kind: 'page',
            id: 'app-info',
            titleKey: 'menu.appInfo',
            icon: Info,
            keywords: ['menuKeyword.webVersion', 'menuKeyword.openSource'],
          },
          { kind: 'action', id: 'sign-out', titleKey: 'menu.signOut', icon: SquareArrowRight, action: 'signOut' },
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
