import { SignOut24Regular } from '@fluentui/react-icons/headless/svg/sign-out'

import type { AccountPermission, FeatureKey } from '@/entities/merchant'
import { env } from '@/shared/config/env'
import type { MessageKey } from '@/shared/i18n'
import {
  alertIcon,
  bookIcon,
  buildingGovernmentIcon,
  buildingStoreIcon,
  calendarIcon,
  chatIcon,
  clipboardTextEditIcon,
  clockIcon,
  coinMultipleIcon,
  creditCardIcon,
  dataBarVerticalAscendingIcon,
  dismissCircleIcon,
  documentFolderIcon,
  documentTextIcon,
  kakaoTalkIcon,
  historyIcon,
  megaphoneLoudIcon,
  numberSymbolSquareIcon,
  phoneIcon,
  questionCircleIcon,
  receiptIcon,
  savingsIcon,
  sendIcon,
  settingsIcon,
  vaultIcon,
} from '@/shared/ui/color-icons'
import type { BadgeIcon } from '@/shared/ui/icon-badge'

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
  /** 메뉴는 그림 아이콘(앱 홈과 같은 뜻이면 같은 그림). */
  icon: BadgeIcon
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
  /** `tiles`: 그림 아이콘 칸 격자(이름만으로 뜻이 통하는 묶음). 없으면 줄(키워드 설명이 필요한 묶음·설정형). */
  display?: 'tiles' | 'rows'
  items: MenuItem[]
}

export type TabMenu = {
  titleKey: MessageKey
  sections: MenuSection[]
}

export const MENU_CATALOG: Record<TabId, TabMenu> = {
  transactions: {
    titleKey: 'tab.transactions',
    // 시안(`src/pages/preview/screens/transactions-screen.tsx`) 묶음을 둘로 모았다: 보는 것(조회) / 결제 받기.
    // 결제 요청을 쓸 수 없는 계정은 조회 한 묶음만 남아 칸이 흩어지지 않는다.
    // 결제 받기 묶음은 계정이 결제 요청을 쓸 수 없으면 통째로 빠진다(`permission`).
    sections: [
      {
        id: 'inquiry',
        titleKey: 'section.inquiry',
        display: 'tiles',
        items: [
          { kind: 'page', id: 'history', titleKey: 'menu.transactionHistory', icon: receiptIcon },
          // 거래내역의 필터로 합치지 않고 별도 메뉴로 둔다(결정됨, docs/pending-decisions.md).
          { kind: 'page', id: 'failed', titleKey: 'menu.failedTransactions', icon: dismissCircleIcon },
          {
            kind: 'page',
            id: 'cancel-requests',
            titleKey: 'menu.cancelRequests',
            icon: clipboardTextEditIcon,
            requires: 'cancelRequest',
          },
          // 현금영수증은 간편결제(payment_type 6)만 사용, 나머지는 "이용 불가".
          {
            kind: 'page',
            id: 'cash-receipts',
            titleKey: 'menu.cashReceiptHistory',
            icon: documentTextIcon,
            requires: 'cashReceipt',
          },
          // 차트 메뉴(거래 데이터 집계). 새 리포트는 여기 `<name>-report` 항목을 더하고 화면은 `shared/ui/chart`로 조립한다.
          // 기능 상태와 무관한 조회라 `requires`가 없다(모든 계정이 같은 메뉴를 본다).
          // 앱이 이 경로(`/transactions/sales-report`)로 바로 연다. id를 바꾸면 앱도 고쳐야 한다.
          // 제목만으로는 무엇을 보여 주는지 몰라 키워드를 둔다.
          {
            kind: 'page',
            id: 'sales-report',
            titleKey: 'menu.salesReport',
            icon: dataBarVerticalAscendingIcon,
            keywords: ['menuKeyword.byHour', 'menuKeyword.byWeekday'],
          },
        ],
      },
      {
        id: 'payment-request',
        titleKey: 'section.paymentRequest',
        display: 'tiles',
        items: [
          {
            kind: 'page',
            id: 'sms-request',
            titleKey: 'menu.smsRequest',
            icon: chatIcon,
            requires: 'smsRequest',
            permission: 'paymentRequestAllowed',
          },
          {
            kind: 'page',
            id: 'kakao-request',
            titleKey: 'menu.kakaoRequest',
            icon: kakaoTalkIcon,
            requires: 'kakaoRequest',
            permission: 'paymentRequestAllowed',
          },
          // 키인 결제는 보류(결정됨): 화면은 준비 중 화면이고 메뉴 상태만 보여 준다.
          {
            kind: 'page',
            id: 'keyin-request',
            titleKey: 'menu.keyinRequest',
            icon: numberSymbolSquareIcon,
            requires: 'keyinRequest',
            permission: 'paymentRequestAllowed',
          },
          // 결제 요청의 기록이라 같은 묶음.
          {
            kind: 'page',
            id: 'sms-history',
            titleKey: 'menu.smsHistory',
            icon: historyIcon,
            requires: 'smsRequest',
            permission: 'paymentRequestAllowed',
          },
          {
            kind: 'page',
            id: 'kakao-history',
            titleKey: 'menu.kakaoHistory',
            icon: sendIcon,
            requires: 'kakaoRequest',
            permission: 'paymentRequestAllowed',
          },
        ],
      },
    ],
  },
  settlement: {
    titleKey: 'tab.settlement',
    // 두 묶음: 돈이 들어오는 흐름(입금) / 기간 단위로 모아 보는 자료(리포트·신고).
    sections: [
      {
        id: 'deposit',
        titleKey: 'section.deposit',
        display: 'tiles',
        items: [
          // 정산 내역은 필수 항목이라 늘 맨 위. 정산 달력을 합친 화면이다(2026-12-06): 앱 딥링크가 여는 옛 주소
          // `/settlement/calendar`는 별칭으로 이 화면에 온다. 달력이 메뉴 이름에 없어 키워드로 알린다(메뉴 검색도 찾는다).
          {
            kind: 'page',
            id: 'history',
            titleKey: 'menu.settlementHistory',
            icon: calendarIcon,
            aliases: ['calendar'],
            keywords: ['menuKeyword.depositCalendar', 'menuKeyword.scheduledDeposits'],
          },
          // 앱 딥링크(`nav.open`)가 `/settlement/payout-holds`를 연다. id를 바꾸면 앱도 고쳐야 한다.
          { kind: 'page', id: 'payout-holds', titleKey: 'menu.payoutHolds', icon: clockIcon },
          {
            kind: 'page',
            id: 'prepayments',
            titleKey: 'menu.prepayments',
            icon: savingsIcon,
            permission: 'prepayAllowed',
          },
        ],
      },
      {
        id: 'report',
        titleKey: 'section.settlementReport',
        items: [
          { kind: 'page', id: 'deposit-report', titleKey: 'menu.depositReport', icon: coinMultipleIcon },
          { kind: 'page', id: 'vat-report', titleKey: 'menu.vatReport', icon: buildingGovernmentIcon },
        ],
      },
    ],
  },
  menu: {
    titleKey: 'tab.menu',
    // 시안(`src/pages/preview/screens/menu-screen.tsx`): 가맹점 → 고객지원 → 계정.
    sections: [
      {
        id: 'merchant',
        titleKey: 'section.merchant',
        display: 'tiles',
        items: [
          // 앱 홈 "내 가맹점" 카드가 `nav.open`으로 이 경로(`/menu/merchant-info`)를 연다. id를 바꾸면 앱도 고쳐야 한다.
          {
            kind: 'page',
            id: 'merchant-info',
            titleKey: 'menu.merchantInfo',
            icon: buildingStoreIcon,
            keywords: ['menuKeyword.paymentType', 'menuKeyword.paymentServices'],
          },
          // 계좌·수수료는 보기 전용(변경은 고객센터). 가맹점마다 달라 가맹점 정보와 같은 틀(1곳 바로, 여러 곳 목록)을 쓴다.
          {
            kind: 'page',
            id: 'settlement-account',
            titleKey: 'menu.settlementAccount',
            icon: vaultIcon,
            keywords: ['menuKeyword.settlementCycle', 'menuKeyword.feeRates'],
          },
          // 서류 하나짜리 묶음을 따로 만들지 않고 가맹점 묶음에 둔다(서류는 가맹점 단위 증빙).
          {
            kind: 'page',
            id: 'documents',
            titleKey: 'menu.documents',
            icon: documentFolderIcon,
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
        display: 'tiles',
        items: [
          // 알림함. 앱 홈의 종 아이콘이 `nav.open`으로 이 경로(`/menu/notifications`)를 연다. id를 바꾸면 앱도 고쳐야 한다.
          // 카탈로그에 숨김 장치가 없어(허용 경로도 카탈로그에서 나온다) 목록에도 보인다. 공지 바로 위: 둘 다 "받은 소식".
          { kind: 'page', id: 'notifications', titleKey: 'menu.notifications', icon: alertIcon },
          { kind: 'page', id: 'notices', titleKey: 'menu.notices', icon: megaphoneLoudIcon },
          { kind: 'page', id: 'interest-free', titleKey: 'menu.interestFree', icon: creditCardIcon },
          {
            kind: 'page',
            id: 'faq',
            titleKey: 'menu.faq',
            icon: questionCircleIcon,
            keywords: ['menuKeyword.payment', 'menuKeyword.settlement', 'menuKeyword.cashReceipt'],
          },
          {
            kind: 'external',
            id: 'kakao-channel',
            titleKey: 'menu.kakaoChannel',
            icon: kakaoTalkIcon,
            href: env.kakaoChannelUrl,
          },
          { kind: 'page', id: 'terms', titleKey: 'menu.terms', icon: bookIcon },
        ],
      },
      {
        id: 'account',
        titleKey: 'section.account',
        // 순서는 앱 설정과 같은 흐름: 설정(알림·계정·보안·일반) → 앱 정보 → 로그아웃.
        items: [
          {
            kind: 'action',
            id: 'settings',
            titleKey: 'menu.settings',
            icon: settingsIcon,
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
            icon: phoneIcon,
            keywords: ['menuKeyword.webVersion', 'menuKeyword.openSource'],
          },
          { kind: 'action', id: 'sign-out', titleKey: 'menu.signOut', icon: SignOut24Regular, action: 'signOut' },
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
