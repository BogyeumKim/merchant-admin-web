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

/**
 * 기능 하나: 이 기능을 쓸 수 있는 가맹점 수(앞에서부터 N곳)와, 범위 안에 한 곳도 없을 때의 상태.
 * 단일 가맹점도 같은 모양이다(available 1 또는 0).
 */
export type FeatureSpec = { available: number; otherwise: BlockedStatus }

/** 홈 아래 목록 종류. 서버가 주는 값으로만 바뀐다(대리점이라서가 아니라 kind가 달라서). */
export type HomeListKind = 'recentTransactions' | 'topMerchants'

export type Scenario = {
  id: string
  label: string
  /** 서버 userType(설명용, 화면은 보지 않음). */
  userType: number
  levels: readonly [Level, ...Level[]]
  merchantCount: number
  /** 가맹점 결제 유형(가맹점마다 차례로 돌려 쓴다). 이용 불가 시트 문구에도 쓴다. */
  paymentTypes: readonly [string, ...string[]]
  merchantSuspended: boolean
  /** 거래 탭·홈 작은 숫자(계정 전체 기준. 범위가 좁아지면 비율로 줄인다). */
  counters: { today: number; failedToday: number; cancelPending: number }
  features: Record<PreviewFeature, FeatureSpec>
  home: {
    list: HomeListKind
    /** 참고안(기존 앱의 "단일 + 정산 D+1" 조건을 서버 판단 값 하나로 바꿈). */
    prepayBanner: boolean
  }
}

const on = (available: number): FeatureSpec => ({ available, otherwise: 'unavailable' })
const off = (otherwise: BlockedStatus): FeatureSpec => ({ available: 0, otherwise })
const MID: readonly ['mid'] = ['mid']
const MIXED: readonly [string, ...string[]] = ['단말기', '키인', '온라인', '간편결제']

export const SCENARIOS: readonly [Scenario, ...Scenario[]] = [
  {
    id: 'terminal',
    label: '단말기 가맹점 1곳',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: ['단말기'],
    merchantSuspended: false,
    counters: { today: 38, failedToday: 2, cancelPending: 0 },
    features: {
      smsRequest: off('notApplicable'),
      kakaoRequest: off('notApplicable'),
      keyinRequest: off('notApplicable'),
      cashReceipt: off('notApplicable'),
      cancelRequest: off('notApplicable'),
    },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'keyin',
    label: '키인 1곳, 문자 사용',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: ['키인'],
    merchantSuspended: false,
    counters: { today: 38, failedToday: 2, cancelPending: 1 },
    features: {
      smsRequest: on(1),
      kakaoRequest: off('notApplicable'),
      keyinRequest: on(1),
      cashReceipt: off('notApplicable'),
      cancelRequest: on(1),
    },
    home: { list: 'recentTransactions', prepayBanner: true },
  },
  {
    id: 'online',
    label: '온라인 1곳, 카카오 사용',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: ['온라인'],
    merchantSuspended: false,
    counters: { today: 12, failedToday: 0, cancelPending: 1 },
    features: {
      smsRequest: off('notApplicable'),
      kakaoRequest: on(1),
      keyinRequest: off('unavailable'),
      cashReceipt: off('notApplicable'),
      cancelRequest: on(1),
    },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'easy',
    label: '간편결제 1곳',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: ['간편결제'],
    merchantSuspended: false,
    counters: { today: 54, failedToday: 1, cancelPending: 0 },
    features: {
      smsRequest: off('notApplicable'),
      kakaoRequest: off('notApplicable'),
      keyinRequest: off('unavailable'),
      cashReceipt: on(1),
      cancelRequest: on(1),
    },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'unused',
    label: '키인 1곳, 문자 미사용',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: ['키인'],
    merchantSuspended: false,
    counters: { today: 21, failedToday: 0, cancelPending: 0 },
    features: {
      smsRequest: off('unavailable'),
      kakaoRequest: off('notApplicable'),
      keyinRequest: on(1),
      cashReceipt: off('notApplicable'),
      cancelRequest: on(1),
    },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'suspended',
    label: '이용 정지 1곳',
    userType: 1,
    levels: MID,
    merchantCount: 1,
    paymentTypes: ['키인'],
    merchantSuspended: true,
    counters: { today: 0, failedToday: 0, cancelPending: 0 },
    features: {
      smsRequest: off('suspended'),
      kakaoRequest: off('notApplicable'),
      keyinRequest: off('suspended'),
      cashReceipt: off('notApplicable'),
      cancelRequest: off('suspended'),
    },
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
    counters: { today: 214, failedToday: 6, cancelPending: 3 },
    features: {
      smsRequest: on(9),
      kakaoRequest: on(6),
      keyinRequest: on(12),
      cashReceipt: on(3),
      cancelRequest: on(18),
    },
    home: { list: 'recentTransactions', prepayBanner: false },
  },
  {
    id: 'agency',
    label: '대리점 128곳',
    userType: 5,
    levels: ['l1', 'l2', 'l3', 'mid'],
    merchantCount: 128,
    paymentTypes: MIXED,
    merchantSuspended: false,
    counters: { today: 1342, failedToday: 17, cancelPending: 8 },
    features: {
      smsRequest: on(40),
      kakaoRequest: on(25),
      keyinRequest: on(70),
      cashReceipt: on(10),
      cancelRequest: on(100),
    },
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

export const PREVIEW_SCREENS = ['home', 'transactions', 'list', 'picker', 'menu', 'merchant'] as const
export type PreviewScreen = (typeof PREVIEW_SCREENS)[number]

export const SCREEN_LABELS: Record<PreviewScreen, string> = {
  home: '홈(앱 네이티브 예시)',
  transactions: '거래 탭',
  list: '거래 목록(칩 줄)',
  picker: '결제 요청 가맹점 고르기',
  menu: '전체메뉴',
  merchant: '가맹점 정보',
}

/** 시안 화면 주소. 시나리오를 늘 함께 넘긴다. */
export const previewPath = (screen: PreviewScreen, scenarioId: string, extra: Record<string, string> = {}) =>
  `/preview/${screen}?${new URLSearchParams({ scenario: scenarioId, ...extra }).toString()}`
