/**
 * 디자인 시안 전용 계정 시나리오 표(개발 서버 `/preview`에서만 쓴다. 운영 번들에 들어가지 않는다).
 * 화면은 이 표를 직접 보지 않고 `scope.ts`가 만든 범위 데이터만 본다. 계정 종류 이름은 표에 없다:
 * 계정마다 다른 것은 levels(탐색 단계)와 가맹점 수, 기능별 사용 가맹점 수뿐이다.
 * 값은 모두 누가 봐도 가짜인 더미다.
 */

export type PreviewStatus = 'available' | 'unavailable' | 'suspended' | 'notApplicable'
export type BlockedStatus = Exclude<PreviewStatus, 'available'>
export type PreviewFeature = 'smsRequest' | 'kakaoRequest' | 'keyinRequest' | 'cashReceipt' | 'cancelRequest'

/** 서버가 계정에 맞춰 주는 탐색 단계. 기존 앱 이름(l1/l2/l3/gid/mid)을 그대로 키로 쓴다. */
export type Level = 'l1' | 'l2' | 'l3' | 'gid' | 'mid'

/**
 * 단계 이름표 표 하나. 참고안: 기존 앱(mms-mobile)과 같은 이름이다. 새 이름은 사용자 결정 거리.
 */
export const LEVEL_LABELS: Record<Level, string> = {
  l1: '총판',
  l2: '대리점',
  l3: '딜러',
  gid: '그룹',
  mid: '가맹점',
}

/** 서버 결제 유형 코드(payment_type). 1 단말기, 2 키오스크, 3 키인, 4 온라인, 6 간편결제. */
export type PaymentTypeCode = 1 | 2 | 3 | 4 | 6
export const PAYMENT_TYPE_LABELS: Record<PaymentTypeCode, string> = {
  1: '단말기',
  2: '키오스크',
  3: '키인',
  4: '온라인',
  6: '간편결제',
}

/**
 * 가맹점별 사용 플래그가 꺼진 비율(0 모두 사용, 1 모두 미사용). 레거시 플래그와 같은 두 개뿐이다:
 * sms(문자·카카오톡 공용 sms_flg), keyin(keyin_flg). 어느 가맹점이 꺼질지는 고정 시드 난수로 정한다.
 * 기능 상태는 이 값과 결제 유형·정지 여부로 계산한다(`scope.ts`의 `merchantFeatureStatus`, 서버 규칙과 같음).
 */
export type FlagsOff = { sms: number; keyin: number }

/** 홈 아래 목록 종류. 서버가 주는 값으로만 바뀐다(대리점이라서가 아니라 kind가 달라서). */
export type HomeListKind = 'recentTransactions' | 'topMerchants'

export type Scenario = {
  id: string
  label: string
  /** 서버 userType(설명용, 화면은 보지 않음). */
  userType: number
  levels: readonly [Level, ...Level[]]
  merchantCount: number
  /** 가맹점 결제 유형 코드(가맹점마다 차례로 돌려 쓴다). 이용 불가 시트 문구에도 쓴다. */
  paymentTypes: readonly [PaymentTypeCode, ...PaymentTypeCode[]]
  merchantSuspended: boolean
  flagsOff: FlagsOff
  /** 거래 탭·홈 작은 숫자(계정 전체 기준. 범위가 좁아지면 비율로 줄인다). */
  counters: { today: number; failedToday: number; cancelPending: number }
  home: {
    list: HomeListKind
    /** 참고안(기존 앱의 "단일 + 정산 D+1" 조건을 서버 판단 값 하나로 바꿈). */
    prepayBanner: boolean
  }
}

const MID: readonly ['mid'] = ['mid']
const MIXED: readonly [PaymentTypeCode, ...PaymentTypeCode[]] = [1, 2, 3, 4, 6]
const ALL_ON: FlagsOff = { sms: 0, keyin: 0 }

export const SCENARIOS: readonly [Scenario, ...Scenario[]] = [
  {
    id: 'terminal',
    label: '단말기 가맹점 1곳',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: [1],
    merchantSuspended: false,
    flagsOff: ALL_ON,
    counters: { today: 38, failedToday: 2, cancelPending: 0 },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'keyin',
    label: '키인 1곳, 문자 사용',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: [3],
    merchantSuspended: false,
    flagsOff: ALL_ON,
    counters: { today: 38, failedToday: 2, cancelPending: 1 },
    home: { list: 'recentTransactions', prepayBanner: true },
  },
  {
    id: 'online',
    label: '온라인 1곳, 카카오 사용',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: [4],
    merchantSuspended: false,
    flagsOff: { sms: 0, keyin: 1 },
    counters: { today: 12, failedToday: 0, cancelPending: 1 },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'easy',
    label: '간편결제 1곳',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: [6],
    merchantSuspended: false,
    flagsOff: { sms: 0, keyin: 1 },
    counters: { today: 54, failedToday: 1, cancelPending: 0 },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'unused',
    label: '키인 1곳, 문자 미사용',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: [3],
    merchantSuspended: false,
    flagsOff: { sms: 1, keyin: 0 },
    counters: { today: 21, failedToday: 0, cancelPending: 0 },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'suspended',
    label: '이용 정지 1곳',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: [3],
    merchantSuspended: true,
    flagsOff: ALL_ON,
    counters: { today: 0, failedToday: 0, cancelPending: 0 },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'group',
    label: '그룹 22곳, 유형 섞임',
    userType: 2,
    levels: ['gid', 'mid'],
    merchantCount: 22,
    paymentTypes: MIXED,
    merchantSuspended: false,
    flagsOff: { sms: 0.2, keyin: 0.3 },
    counters: { today: 214, failedToday: 6, cancelPending: 3 },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'agency',
    label: '대리점 1,284곳',
    userType: 5,
    levels: ['l1', 'l2', 'l3', 'gid', 'mid'],
    merchantCount: 1284,
    paymentTypes: MIXED,
    merchantSuspended: false,
    flagsOff: { sms: 0.2, keyin: 0.3 },
    counters: { today: 1342, failedToday: 17, cancelPending: 8 },
    home: { list: 'topMerchants', prepayBanner: false },
  },
]

export const DEFAULT_SCENARIO_ID = 'keyin'

/** 모르는 값이면 기본 시나리오. 표에 기본값이 늘 있으므로 마지막 대안은 첫 행이다. */
export function findScenario(id: string | null): Scenario {
  return (
    SCENARIOS.find((scenario) => scenario.id === id) ??
    SCENARIOS.find((scenario) => scenario.id === DEFAULT_SCENARIO_ID) ??
    SCENARIOS[0]
  )
}

export const PREVIEW_SCREENS = ['home', 'transactions', 'list', 'picker', 'menu', 'merchant', 'tx-filter'] as const
export type PreviewScreen = (typeof PREVIEW_SCREENS)[number]

export const SCREEN_LABELS: Record<PreviewScreen, string> = {
  home: '홈(앱 네이티브 예시)',
  transactions: '거래 탭',
  list: '거래 목록(필터)',
  picker: '결제 요청 가맹점 고르기',
  menu: '전체메뉴',
  merchant: '가맹점 정보',
  'tx-filter': '거래내역 필터 시안(A/B)',
}

/** 시안 화면 주소. 시나리오를 늘 함께 넘긴다. */
export const previewPath = (screen: PreviewScreen, scenarioId: string, extra: Record<string, string> = {}) =>
  `/preview/${screen}?${new URLSearchParams({ scenario: scenarioId, ...extra }).toString()}`
