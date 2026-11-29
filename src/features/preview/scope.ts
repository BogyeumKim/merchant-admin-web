import { createSeededRandom } from '@/shared/api'

import {
  LEVEL_LABELS,
  PAYMENT_TYPE_LABELS,
  type BlockedStatus,
  type Level,
  type PaymentTypeCode,
  type PreviewFeature,
  type PreviewStatus,
  type Scenario,
} from './scenarios'

/**
 * 범위(Scope): 모든 계정을 같은 모양으로 만드는 데이터 하나. 화면은 계정 종류를 모르고 이것만 받는다.
 * - 가맹점 1곳 계정은 "가맹점이 1곳인 범위"일 뿐이라 고를 것이 없다(selectable = false).
 * - 서버가 생기면 levels·가맹점 수·기능별 수를 서버가 주고, 이 파일의 더미 계산(계층 배정)은 지운다.
 */
export type DummyMerchant = {
  index: number
  mid: string
  name: string
  paymentCode: PaymentTypeCode
  /** 결제 유형 이름(화면 표시용). */
  paymentType: string
  suspended: boolean
  /** 레거시 사용 플래그(true = 사용). sms는 문자·카카오톡 공용. */
  smsFlg: boolean
  keyinFlg: boolean
}

/** 사용자가 고른 범위 경로. nodes[i]는 i번째 상위 단계(가맹점 단계 제외)에서 고른 항목, mid는 고른 가맹점. */
export type ScopePath = { nodes: readonly string[]; mid: string | null }
export const EMPTY_PATH: ScopePath = { nodes: [], mid: null }

export type ScopeData = {
  levels: readonly Level[]
  /** 계정 전체 가맹점 수. 1보다 커야 범위를 고를 수 있다. */
  totalCount: number
  selectable: boolean
  /** 지금 범위 안 가맹점. */
  merchants: DummyMerchant[]
  /** 가장 깊이 고른 항목. 없으면 전체. */
  selected: { level: Level; id: string; name: string } | null
  /** 범위 안 결제 유형 이름(하나면 그 이름, 여럿이면 "여러 유형"). */
  paymentTypeLabel: string
  /** 계정 전체 대비 범위 비율(작은 숫자를 줄일 때). */
  ratio: number
}

export type ScopedFeature = { status: 'available'; count: number } | { status: BlockedStatus; count: 0 }

/** 상호 앞부분 후보. 검색(상호 부분 일치)을 시험할 수 있게 몇 가지를 섞는다. 누가 봐도 가짜인 이름만 둔다. */
const NAME_STEMS = ['테스트상점', '테스트카페', '테스트마트', '테스트식당', '테스트약국'] as const
const merchantCache = new Map<string, DummyMerchant[]>()

/**
 * 더미 가맹점 전체(시나리오마다 한 번 만들어 둔다). 상호는 고정 시드 난수로 골라 새로고침해도 같다.
 * 결제 유형은 표의 목록을 차례로 돌린다.
 */
export function allMerchants(scenario: Scenario): DummyMerchant[] {
  const cached = merchantCache.get(scenario.id)
  if (cached) return cached
  const random = createSeededRandom(20261129)
  const merchants = Array.from({ length: scenario.merchantCount }, (_, index): DummyMerchant => {
    const paymentCode = scenario.paymentTypes[index % scenario.paymentTypes.length] ?? scenario.paymentTypes[0]
    return {
      index,
      mid: `TESTMID${String(index + 1).padStart(4, '0')}`,
      name: `${index === 0 ? NAME_STEMS[0] : random.pick(NAME_STEMS)} ${index + 1}호점`,
      paymentCode,
      paymentType: PAYMENT_TYPE_LABELS[paymentCode],
      suspended: scenario.merchantSuspended,
      smsFlg: !random.chance(scenario.flagsOff.sms),
      keyinFlg: !random.chance(scenario.flagsOff.keyin),
    }
  })
  merchantCache.set(scenario.id, merchants)
  return merchants
}

/** 더미 계층 배정: 상위 단계마다 2갈래(i번째 단계 = index의 i번째 비트). */
const segmentOf = (merchant: DummyMerchant, depth: number) => String(((merchant.index >> depth) & 1) + 1)

const underNodes = (merchants: DummyMerchant[], nodes: readonly string[]) =>
  merchants.filter((merchant) => nodes.every((seg, depth) => segmentOf(merchant, depth) === seg))

/** 고른 상위 단계 경로 아래 가맹점(더미 검색 API가 쓴다). */
export const merchantsUnder = (scenario: Scenario, nodes: readonly string[]) =>
  underNodes(allMerchants(scenario), nodes)

/** 상위 단계 항목 이름. 예: "테스트대리점 1-2". */
export const nodeName = (level: Level, segments: readonly string[]) =>
  `테스트${LEVEL_LABELS[level]} ${segments.join('-')}`

export function resolveScope(scenario: Scenario, path: ScopePath): ScopeData {
  const all = allMerchants(scenario)
  const narrowed = underNodes(all, path.nodes)
  const picked = narrowed.find((merchant) => merchant.mid === path.mid)
  const merchants = picked ? [picked] : narrowed
  const depth = path.nodes.length
  const nodeLevel = scenario.levels[depth - 1]
  const selected = picked
    ? { level: 'mid' as const, id: picked.mid, name: picked.name }
    : nodeLevel
      ? { level: nodeLevel, id: path.nodes.join('-'), name: nodeName(nodeLevel, path.nodes) }
      : null
  const types = [...new Set(merchants.map((merchant) => merchant.paymentType))]

  return {
    levels: scenario.levels,
    totalCount: all.length,
    selectable: all.length > 1,
    merchants,
    selected,
    paymentTypeLabel: types.length === 1 ? (types[0] ?? '') : '여러 유형',
    ratio: merchants.length / Math.max(all.length, 1),
  }
}

/**
 * 시트의 한 단계 목록. 위 단계를 고르지 않았으면 그 단계 항목을 평평하게 모두 보여 준다(단계 탭을 잠그지 않음).
 * 상위 단계 항목 id는 위에서부터의 경로("1-2")라 고르면 그대로 경로가 된다.
 */
export function stepItems(scenario: Scenario, path: ScopePath, levelIndex: number) {
  const level = scenario.levels[levelIndex] ?? 'mid'
  const base = underNodes(allMerchants(scenario), path.nodes.slice(0, levelIndex))
  if (level === 'mid') {
    return base.map((merchant) => ({ id: merchant.mid, name: merchant.name, sub: merchant.mid, count: 1 }))
  }
  const groups = new Map<string, number>()
  for (const merchant of base) {
    const key = Array.from({ length: levelIndex + 1 }, (_, depth) => segmentOf(merchant, depth)).join('-')
    groups.set(key, (groups.get(key) ?? 0) + 1)
  }
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, count]) => ({ id: key, name: nodeName(level, key.split('-')), sub: `${count}곳`, count }))
}

/** 홈 상단 바 제목 글자: 고른 항목 → 1곳이면 그 가맹점 → 아니면 "전체 가맹점". 여러 곳이면 " · N곳". */
export function scopeLabel(scope: ScopeData) {
  const name =
    scope.selected?.name ?? (scope.merchants.length === 1 ? scope.merchants[0]?.name : undefined) ?? '전체 가맹점'
  return { name, count: scope.merchants.length > 1 ? ` · ${scope.merchants.length.toLocaleString('ko-KR')}곳` : '' }
}

/**
 * 서버 기능 판단 규칙(main bbf8563) 그대로: 해당 없음(결제 유형) → 정지 → 미사용(플래그) → 사용.
 * 문자 3(sms_flg), 카카오톡 4(sms_flg), 키인 1·2 제외(keyin_flg), 현금영수증 6, 취소 요청 3·4·6.
 * 서버가 생기면 지운다(웹은 서버가 준 상태만 그린다).
 */
const APPLICABLE: Record<PreviewFeature, (code: PaymentTypeCode) => boolean> = {
  smsRequest: (code) => code === 3,
  kakaoRequest: (code) => code === 4,
  keyinRequest: (code) => code !== 1 && code !== 2,
  cashReceipt: (code) => code === 6,
  cancelRequest: (code) => code === 3 || code === 4 || code === 6,
}
const FLAG: Partial<Record<PreviewFeature, (merchant: DummyMerchant) => boolean>> = {
  smsRequest: (merchant) => merchant.smsFlg,
  kakaoRequest: (merchant) => merchant.smsFlg,
  keyinRequest: (merchant) => merchant.keyinFlg,
}

export function merchantFeatureStatus(merchant: DummyMerchant, feature: PreviewFeature): PreviewStatus {
  if (!APPLICABLE[feature](merchant.paymentCode)) return 'notApplicable'
  if (merchant.suspended) return 'suspended'
  if (FLAG[feature]?.(merchant) === false) return 'unavailable'
  return 'available'
}

/**
 * 범위 안에서 이 기능을 쓸 수 있는 가맹점 수와 상태. 여러 곳 계정의 상태 합치기는 웹 본 코드
 * `resolveAccountFeature`와 같다: 한 곳이라도 사용 → 사용, 모두 해당 없음 → 이용 불가, 미사용 없이 정지만 → 정지, 그 밖 → 미사용.
 */
export function scopedFeature(_scenario: Scenario, scope: ScopeData, feature: PreviewFeature): ScopedFeature {
  const statuses = scope.merchants.map((merchant) => merchantFeatureStatus(merchant, feature))
  const count = statuses.filter((status) => status === 'available').length
  if (count > 0) return { status: 'available', count }
  const blocked: BlockedStatus = statuses.every((status) => status === 'notApplicable')
    ? 'notApplicable'
    : !statuses.includes('unavailable') && statuses.includes('suspended')
      ? 'suspended'
      : 'unavailable'
  return { status: blocked, count: 0 }
}

/** 이 기능을 쓸 수 있는 범위 안 가맹점(결제 요청 고르기). */
export const usableMerchants = (scope: ScopeData, feature: PreviewFeature) =>
  scope.merchants.filter((merchant) => merchantFeatureStatus(merchant, feature) === 'available')

/** 작은 숫자를 범위 비율로 줄인다(더미). */
export const scaled = (value: number, scope: ScopeData) => Math.round(value * scope.ratio)
