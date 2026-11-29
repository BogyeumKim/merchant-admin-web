/**
 * 디자인 시안 전용 계정 시나리오 표(개발 서버 `/preview`에서만 쓴다. 운영 번들에 들어가지 않는다).
 * 값은 모두 누가 봐도 가짜인 더미다. 실제 서버 판단 규칙(references 15절)을 흉내만 낸다.
 */

export type PreviewStatus = 'available' | 'unavailable' | 'suspended' | 'notApplicable'
export type PreviewFeature = 'smsRequest' | 'kakaoRequest' | 'keyinRequest' | 'cashReceipt' | 'cancelRequest'
export type PreviewAccount = 'single' | 'group' | 'agency'

/** 상태 + (여러 가맹점 계정이면) 그 기능을 쓸 수 있는 가맹점 수. */
export type FeatureState = { status: PreviewStatus; count?: number }

export type Scenario = {
  id: string
  label: string
  account: PreviewAccount
  /** 단일이면 1. */
  merchantCount: number
  /** 단일 가맹점의 결제 유형 이름(이용 불가 시트 문구에 쓴다). 여러 곳이면 "여러 유형". */
  paymentType: string
  merchantSuspended: boolean
  /** 정산 주기. 선지급 배너는 단일 + D+1일 때만. */
  settlement: 'D+1' | 'D+2' | 'D+3'
  /** 거래 탭 행 오른쪽 작은 숫자(홈과 같은 counters). */
  counters: { today: number; failedToday: number; cancelPending: number }
  features: Record<PreviewFeature, FeatureState>
}

const A: FeatureState = { status: 'available' }
const U: FeatureState = { status: 'unavailable' }
const S: FeatureState = { status: 'suspended' }
const N: FeatureState = { status: 'notApplicable' }
const n = (count: number): FeatureState => ({ status: 'available', count })

export const SCENARIOS: readonly [Scenario, ...Scenario[]] = [
  {
    id: 'terminal',
    label: '단말기 단일',
    account: 'single',
    merchantCount: 1,
    paymentType: '단말기',
    merchantSuspended: false,
    settlement: 'D+2',
    counters: { today: 38, failedToday: 2, cancelPending: 0 },
    features: { smsRequest: N, kakaoRequest: N, keyinRequest: N, cashReceipt: N, cancelRequest: N },
  },
  {
    id: 'keyin',
    label: '키인 단일, 문자 사용',
    account: 'single',
    merchantCount: 1,
    paymentType: '키인',
    merchantSuspended: false,
    settlement: 'D+1',
    counters: { today: 38, failedToday: 2, cancelPending: 1 },
    features: { smsRequest: A, kakaoRequest: N, keyinRequest: A, cashReceipt: N, cancelRequest: A },
  },
  {
    id: 'online',
    label: '온라인 단일, 카카오 사용',
    account: 'single',
    merchantCount: 1,
    paymentType: '온라인',
    merchantSuspended: false,
    settlement: 'D+2',
    counters: { today: 12, failedToday: 0, cancelPending: 1 },
    features: { smsRequest: N, kakaoRequest: A, keyinRequest: U, cashReceipt: N, cancelRequest: A },
  },
  {
    id: 'easy',
    label: '간편결제 단일',
    account: 'single',
    merchantCount: 1,
    paymentType: '간편결제',
    merchantSuspended: false,
    settlement: 'D+3',
    counters: { today: 54, failedToday: 1, cancelPending: 0 },
    features: { smsRequest: N, kakaoRequest: N, keyinRequest: U, cashReceipt: A, cancelRequest: A },
  },
  {
    id: 'unused',
    label: '키인, 문자 미사용',
    account: 'single',
    merchantCount: 1,
    paymentType: '키인',
    merchantSuspended: false,
    settlement: 'D+2',
    counters: { today: 21, failedToday: 0, cancelPending: 0 },
    features: { smsRequest: U, kakaoRequest: N, keyinRequest: A, cashReceipt: N, cancelRequest: A },
  },
  {
    id: 'suspended',
    label: '가맹점 이용 정지',
    account: 'single',
    merchantCount: 1,
    paymentType: '키인',
    merchantSuspended: true,
    settlement: 'D+2',
    counters: { today: 0, failedToday: 0, cancelPending: 0 },
    features: { smsRequest: S, kakaoRequest: N, keyinRequest: S, cashReceipt: N, cancelRequest: S },
  },
  {
    id: 'group',
    label: '묶음 22곳, 유형 섞임',
    account: 'group',
    merchantCount: 22,
    paymentType: '여러 유형',
    merchantSuspended: false,
    settlement: 'D+2',
    counters: { today: 214, failedToday: 6, cancelPending: 3 },
    features: { smsRequest: n(9), kakaoRequest: n(6), keyinRequest: n(12), cashReceipt: n(3), cancelRequest: n(18) },
  },
  {
    id: 'agency',
    label: '대리점 128곳',
    account: 'agency',
    merchantCount: 128,
    paymentType: '여러 유형',
    merchantSuspended: false,
    settlement: 'D+2',
    counters: { today: 1342, failedToday: 17, cancelPending: 8 },
    features: {
      smsRequest: n(40),
      kakaoRequest: n(25),
      keyinRequest: n(70),
      cashReceipt: n(10),
      cancelRequest: n(100),
    },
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

export const PREVIEW_SCREENS = ['home', 'transactions', 'picker', 'scope', 'menu', 'merchant'] as const
export type PreviewScreen = (typeof PREVIEW_SCREENS)[number]

export const SCREEN_LABELS: Record<PreviewScreen, string> = {
  home: '홈(앱 네이티브 예시)',
  transactions: '거래 탭',
  picker: '결제 요청 가맹점 고르기',
  scope: '범위 선택',
  menu: '전체메뉴',
  merchant: '가맹점 정보',
}

/** 시안 화면 주소. 시나리오를 늘 함께 넘긴다. */
export const previewPath = (screen: PreviewScreen, scenarioId: string, extra: Record<string, string> = {}) =>
  `/preview/${screen}?${new URLSearchParams({ scenario: scenarioId, ...extra }).toString()}`

/** 더미 가맹점 목록: 수만큼 "테스트상점 N호점". 시나리오의 결제 유형을 돌려 쓴다. */
export type DummyMerchant = { mid: string; name: string; paymentType: string }

const TYPES = ['단말기', '키인', '온라인', '간편결제']

export const dummyMerchants = (count: number): DummyMerchant[] =>
  Array.from({ length: count }, (_, index) => ({
    mid: `TESTMID${String(index + 1).padStart(4, '0')}`,
    name: `테스트상점 ${index + 1}호점`,
    paymentType: TYPES[index % TYPES.length] ?? '키인',
  }))
