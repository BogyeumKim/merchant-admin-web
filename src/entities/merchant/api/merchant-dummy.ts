import { ApiError, createSeededRandom, paginateDummy } from '@/shared/api'
import { getDevScenario, type DevScenario } from '@/shared/config/dev-scenario'

import {
  combineFeatureStatuses,
  FEATURE_KEYS,
  FEATURE_STATUSES,
  type FeatureKey,
  type FeatureStatus,
  type FeatureStatusCounts,
  type FeatureSummary,
  type MerchantStatus,
  type MyFeatures,
  type PaymentTypeCode,
} from '../model/feature-status'
import type { AccountScope, ScopeFilter, ScopeLevel } from '../model/scope'

import type { MerchantListItem, MerchantListPage, MerchantListQuery } from './merchant-list-api'
import type { ScopeNode, ScopeNodePage, ScopeNodeParams } from './scope-node-api'

/**
 * 가맹점 더미(서버 계약 전). 개발용 계정 시나리오(`?devScenario=`, shared/config/dev-scenario.ts)에 따라 범위가 바뀐다.
 * 값은 모두 가짜다(상호 "테스트상점 n호점", MID "TESTMID0001"). 서버가 생기면 이 파일을 지운다.
 */
type DummyScenario = {
  levels: readonly [ScopeLevel, ...ScopeLevel[]]
  merchantCount: number
  /** 가맹점 결제 유형 코드(가맹점마다 차례로 돌려 쓴다). */
  paymentTypes: readonly [PaymentTypeCode, ...PaymentTypeCode[]]
  suspended: boolean
  /** 사용 플래그가 꺼진 비율(0 모두 사용, 1 모두 미사용). sms는 문자·카카오톡 공용(sms_flg), keyin은 keyin_flg. */
  flagsOff: { sms: number; keyin: number }
}

const MID: readonly ['mid'] = ['mid']
const MIXED: readonly [PaymentTypeCode, ...PaymentTypeCode[]] = [1, 2, 3, 4, 6]
const ALL_ON = { sms: 0, keyin: 0 }

/** 시안(`src/features/preview/scenarios.ts`)과 같은 표. 계정 종류 이름은 없다: 다른 것은 단계·가맹점 수·유형·플래그뿐. */
const SCENARIOS: Record<DevScenario, DummyScenario> = {
  terminal: { levels: MID, merchantCount: 1, paymentTypes: [1], suspended: false, flagsOff: ALL_ON },
  kiosk: { levels: MID, merchantCount: 1, paymentTypes: [2], suspended: false, flagsOff: ALL_ON },
  keyin: { levels: MID, merchantCount: 1, paymentTypes: [3], suspended: false, flagsOff: ALL_ON },
  // 온라인: 카카오톡 사용, 키인은 꺼짐.
  online: { levels: MID, merchantCount: 1, paymentTypes: [4], suspended: false, flagsOff: { sms: 0, keyin: 1 } },
  // 간편결제: 현금영수증, 키인은 꺼짐.
  easy: { levels: MID, merchantCount: 1, paymentTypes: [6], suspended: false, flagsOff: { sms: 0, keyin: 1 } },
  // 키인 1곳, 문자 미사용.
  unused: { levels: MID, merchantCount: 1, paymentTypes: [3], suspended: false, flagsOff: { sms: 1, keyin: 0 } },
  suspended: { levels: MID, merchantCount: 1, paymentTypes: [3], suspended: true, flagsOff: ALL_ON },
  group: {
    levels: ['gid', 'mid'],
    merchantCount: 22,
    paymentTypes: MIXED,
    suspended: false,
    flagsOff: { sms: 0.2, keyin: 0.3 },
  },
  // 딜러 계정: 자기 단계(l3)부터 아래만. 모든 가맹점은 그룹에 속하므로 gid가 늘 들어간다.
  dealer: {
    levels: ['l3', 'gid', 'mid'],
    merchantCount: 86,
    paymentTypes: MIXED,
    suspended: false,
    flagsOff: { sms: 0.2, keyin: 0.3 },
  },
  // 대리점 계정: l2부터.
  branch: {
    levels: ['l2', 'l3', 'gid', 'mid'],
    merchantCount: 342,
    paymentTypes: MIXED,
    suspended: false,
    flagsOff: { sms: 0.2, keyin: 0.3 },
  },
  // 총판 계정: l1부터.
  agency: {
    levels: ['l1', 'l2', 'l3', 'gid', 'mid'],
    merchantCount: 1284,
    paymentTypes: MIXED,
    suspended: false,
    flagsOff: { sms: 0.2, keyin: 0.3 },
  },
}

type DummyMerchant = {
  index: number
  merchantId: string
  merchantName: string
  paymentType: PaymentTypeCode
  suspended: boolean
  /** 레거시 사용 플래그(true = 사용). sms는 문자·카카오톡 공용. */
  smsOn: boolean
  keyinOn: boolean
}

/** 상호 앞부분 후보(검색 부분 일치를 시험할 수 있게 몇 가지를 섞는다). 누가 봐도 가짜인 이름만 둔다. */
const NAME_STEMS = ['테스트상점', '테스트카페', '테스트마트', '테스트식당', '테스트약국'] as const
const cache = new Map<DevScenario, DummyMerchant[]>()

const scenario = () => SCENARIOS[getDevScenario()]

/** 시나리오의 가맹점 전체. 고정 시드라 새로고침해도 같다. */
function scenarioMerchants(): DummyMerchant[] {
  const id = getDevScenario()
  const cached = cache.get(id)
  if (cached) return cached
  const { merchantCount, paymentTypes, suspended, flagsOff } = SCENARIOS[id]
  const random = createSeededRandom(20261129)
  const merchants = Array.from({ length: merchantCount }, (_, index): DummyMerchant => {
    const paymentType = paymentTypes[index % paymentTypes.length] ?? paymentTypes[0]
    return {
      index,
      merchantId: `TESTMID${String(index + 1).padStart(4, '0')}`,
      merchantName: `${index === 0 ? NAME_STEMS[0] : random.pick(NAME_STEMS)} ${index + 1}호점`,
      paymentType,
      suspended,
      smsOn: !random.chance(flagsOff.sms),
      keyinOn: !random.chance(flagsOff.keyin),
    }
  })
  cache.set(id, merchants)
  return merchants
}

/** 다른 더미(거래 등)가 같은 가맹점 구성을 쓰도록 연다. 서버 연동 뒤 함께 지운다. */
export const getDummyMerchants = (): { id: string; name: string }[] =>
  scenarioMerchants().map((item) => ({ id: item.merchantId, name: item.merchantName }))

type NodeLevel = Exclude<ScopeLevel, 'mid'>

/** 상위 단계 항목 이름(누가 봐도 가짜): "테스트대리점 1-2". */
const NODE_NAME: Record<NodeLevel, string> = {
  l1: '테스트총판',
  l2: '테스트대리점',
  l3: '테스트딜러',
  gid: '테스트그룹',
}

/**
 * 앱에서 받은 범위(`<단계>:<ID>`, 이름 없음)의 표시 이름(더미). 시나리오에 없는 단계·ID면 `null`.
 * 가맹점은 상호, 상위 단계는 "테스트그룹 1-2"(`nodeIds`의 경로 id와 같은 모양).
 */
export function dummyScopeName(level: ScopeLevel, id: string): string | null {
  if (level === 'mid') return scenarioMerchants().find((item) => item.merchantId === id)?.merchantName ?? null
  const depth = scenario().levels.indexOf(level)
  if (depth === -1 || !new RegExp(`^[12](-[12]){${depth}}$`).test(id)) return null
  return `${NODE_NAME[level]} ${id}`
}

const merchantStatus = (item: DummyMerchant): MerchantStatus => (item.suspended ? 'suspended' : 'active')

/**
 * 서버 규칙 재현(main bbf8563). 판단 순서: notApplicable(정지여도 우선) → suspended → unavailable → available.
 * 문자는 유형 3, 카카오톡은 유형 4(둘 다 sms_flg), 키인은 1·2를 뺀 유형(keyin_flg), 현금영수증은 6만,
 * 취소 요청은 3·4·6(플래그 없음).
 */
const APPLIES: Record<FeatureKey, (type: PaymentTypeCode) => boolean> = {
  smsRequest: (type) => type === 3,
  kakaoRequest: (type) => type === 4,
  keyinRequest: (type) => type !== 1 && type !== 2,
  cashReceipt: (type) => type === 6,
  cancelRequest: (type) => type === 3 || type === 4 || type === 6,
}
const FLAG_ON: Record<FeatureKey, (item: DummyMerchant) => boolean> = {
  smsRequest: (item) => item.smsOn,
  kakaoRequest: (item) => item.smsOn,
  keyinRequest: (item) => item.keyinOn,
  cashReceipt: () => true,
  cancelRequest: () => true,
}

function featureStatus(item: DummyMerchant, key: FeatureKey): FeatureStatus {
  if (!APPLIES[key](item.paymentType)) return 'notApplicable'
  if (item.suspended) return 'suspended'
  return FLAG_ON[key](item) ? 'available' : 'unavailable'
}

const featureStatuses = (item: DummyMerchant) =>
  Object.fromEntries(FEATURE_KEYS.map((key) => [key, featureStatus(item, key)])) as Record<FeatureKey, FeatureStatus>

/** 계정 범위 더미: 단계·가맹점 수·결제 유형과 계정 전체 기준 기능 상태. */
export function buildAccountScope(): AccountScope {
  const merchants = scenarioMerchants()
  const [only] = merchants
  return {
    // 1곳이면 그 상호, 여러 곳이면 누가 봐도 가짜인 대표 이름.
    displayName: merchants.length === 1 && only ? only.merchantName : '테스트상점 본사',
    levels: scenario().levels,
    merchantCount: merchants.length,
    paymentTypes: [...new Set(merchants.map((item) => item.paymentType))],
    features: Object.fromEntries(
      FEATURE_KEYS.map((key) => [key, combineFeatureStatuses(merchants.map((item) => featureStatus(item, key)))]),
    ) as Record<FeatureKey, FeatureStatus>,
  }
}

// ---- 이전 계약(계정 종류별 API) 더미. TODO(서버 계약 변경 예정): 새 계약이 나오면 함께 지운다. ----

const forbidden = () => new ApiError({ status: 403, code: 'FORBIDDEN' })

/** MID 계정 전용 API. 여러 곳 시나리오에서는 서버처럼 403. */
export function buildMyFeatures(): MyFeatures {
  const merchants = scenarioMerchants()
  const [only] = merchants
  if (merchants.length !== 1 || !only) throw forbidden()
  return {
    merchantId: only.merchantId,
    merchantName: only.merchantName,
    status: merchantStatus(only),
    paymentType: only.paymentType,
    features: featureStatuses(only),
  }
}

/** 그룹 계정 전용 API. 1곳 시나리오에서는 서버처럼 403. */
export function buildFeatureSummary(): FeatureSummary {
  const merchants = scenarioMerchants()
  if (merchants.length === 1) throw forbidden()
  const statuses = merchants.map(featureStatuses)
  const counts = (key: FeatureKey): FeatureStatusCounts =>
    Object.fromEntries(
      FEATURE_STATUSES.map((status) => [status, statuses.filter((entry) => entry[key] === status).length]),
    ) as FeatureStatusCounts
  return {
    totalCount: merchants.length,
    activeCount: merchants.filter((item) => !item.suspended).length,
    features: Object.fromEntries(FEATURE_KEYS.map((key) => [key, counts(key)])) as FeatureSummary['features'],
  }
}

/**
 * 더미 계층 배정: 상위 단계마다 2갈래(i번째 단계 = index의 i번째 비트). id는 위에서부터의 경로("1-2").
 * 경로라서 한 가맹점의 gid → l3 → l2 → l1이 늘 이어진다(그룹 "1-2-1-2"의 딜러는 "1-2-1"). 시나리오 levels에 gid가 늘 있으므로
 * 그룹 없는 가맹점은 없다. 비트가 낮은 쪽부터 갈리므로 앞 16곳만으로도 모든 갈래가 채워진다(거래·정산 더미는 앞 30곳만 쓴다).
 */
function nodeIds(item: DummyMerchant): Pick<MerchantListItem, 'gid' | 'l1Vid' | 'l2Vid' | 'l3Vid'> {
  const ids: Pick<MerchantListItem, 'gid' | 'l1Vid' | 'l2Vid' | 'l3Vid'> = {}
  const segments: string[] = []
  scenario().levels.forEach((level, depth) => {
    if (level === 'mid') return
    segments.push(String(((item.index >> depth) & 1) + 1))
    const id = segments.join('-')
    if (level === 'gid') ids.gid = id
    else if (level === 'l1') ids.l1Vid = id
    else if (level === 'l2') ids.l2Vid = id
    else ids.l3Vid = id
  })
  return ids
}

/** MID처럼 보이는 검색어(영문으로 시작하는 영문·숫자). 이때는 MID 앞부분 일치, 아니면 상호 부분 일치(서버 규칙 가정). */
const MID_LIKE = /^[a-z][a-z0-9]*$/i

/**
 * 개발 확인용 실패 흉내(첫 페이지 `first` / 다음 페이지 `next`). 화면 코드는 부르지 않는다: 개발 서버 콘솔에서
 * `(await import('/src/entities/merchant/api/merchant-dummy.ts')).failMerchantPagesForDev('next')`처럼 켠다.
 * 같은 요청이 자동 재시도(최대 2번)까지 실패하고, 사용자가 [다시 시도]를 누르면 성공한다.
 */
let devFailure: 'first' | 'next' | null = null
const devFailures = new Map<string, number>()
const FAILS_BEFORE_SUCCESS = 3
export function failMerchantPagesForDev(mode: 'first' | 'next' | null): void {
  devFailure = mode
  devFailures.clear()
}

/** 가맹점 검색 더미: 범위 → 상태·기능 → 검색어 순으로 거른 전체 목록(MID 순)을 커서로 자른다. */
export function buildMerchantPage(params: MerchantListQuery): MerchantListPage {
  if (devFailure !== null && (devFailure === 'first') === (params.cursor === null)) {
    const key = JSON.stringify(params)
    const count = devFailures.get(key) ?? 0
    if (count < FAILS_BEFORE_SUCCESS) {
      devFailures.set(key, count + 1)
      throw new ApiError({ status: 0, code: 'NETWORK_ERROR' })
    }
  }

  const keyword = params.keyword?.trim() ?? ''
  const byMid = MID_LIKE.test(keyword)
  const rows = scenarioMerchants()
    .map((item) => ({
      merchantId: item.merchantId,
      merchantName: item.merchantName,
      status: merchantStatus(item),
      paymentType: item.paymentType,
      ...nodeIds(item),
      features: featureStatuses(item),
    }))
    .filter(
      (row) =>
        (keyword === '' ||
          (byMid
            ? row.merchantId.toUpperCase().startsWith(keyword.toUpperCase())
            : row.merchantName.includes(keyword))) &&
        (params.status === undefined || row.status === params.status) &&
        (params.feature === undefined ||
          params.featureState === undefined ||
          row.features[params.feature] === params.featureState),
    )
  return { ...paginateDummy(rows, params), totalCount: rows.length }
}

// ---- 범위 단계 목록(필터 시트의 가맹점 단계)과 다른 더미의 범위 거르기 ----

const NODE_KEY: Record<NodeLevel, keyof ReturnType<typeof nodeIds>> = {
  l1: 'l1Vid',
  l2: 'l2Vid',
  l3: 'l3Vid',
  gid: 'gid',
}

function inScope(item: DummyMerchant, scope: ScopeFilter | undefined): boolean {
  if (!scope) return true
  if (scope.level === 'mid') return item.merchantId === scope.id
  return nodeIds(item)[NODE_KEY[scope.level]] === scope.id
}

/** 범위 단계 목록 더미: 부모 아래의 한 단계 항목(가맹점 단계면 가맹점)을 id 순으로 `size`개까지. */
export function buildScopeNodes(params: ScopeNodeParams): ScopeNodePage {
  const merchants = scenarioMerchants().filter((item) => inScope(item, params.parent))
  const { level } = params
  let nodes: ScopeNode[]
  if (level === 'mid') {
    nodes = merchants.map((item) => ({ level, id: item.merchantId, name: item.merchantName, merchantCount: 1 }))
  } else {
    const counts = new Map<string, number>()
    for (const item of merchants) {
      const id = nodeIds(item)[NODE_KEY[level]]
      if (id !== undefined) counts.set(id, (counts.get(id) ?? 0) + 1)
    }
    nodes = [...counts]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, merchantCount]) => ({ level, id, name: `${NODE_NAME[level]} ${id}`, merchantCount }))
  }
  return { items: nodes.slice(0, params.size), totalCount: nodes.length }
}

/**
 * 범위 안 가맹점 id(다른 더미가 범위로 거를 때 쓴다). 범위가 없으면 `null`(거르지 않음).
 * 서버가 생기면 범위 거르기는 서버가 하므로 이 함수와 함께 지운다.
 */
export function dummyMerchantIdsInScope(scope: ScopeFilter | undefined): ReadonlySet<string> | null {
  if (!scope) return null
  return new Set(
    scenarioMerchants()
      .filter((item) => inScope(item, scope))
      .map((item) => item.merchantId),
  )
}
