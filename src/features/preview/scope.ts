import { LEVEL_LABELS, type BlockedStatus, type Level, type PreviewFeature, type Scenario } from './scenarios'

/**
 * 범위(Scope): 모든 계정을 같은 모양으로 만드는 데이터 하나. 화면은 계정 종류를 모르고 이것만 받는다.
 * - 가맹점 1곳 계정은 "가맹점이 1곳인 범위"일 뿐이라 고를 것이 없다(selectable = false).
 * - 서버가 생기면 levels·가맹점 수·기능별 수를 서버가 주고, 이 파일의 더미 계산(계층 배정)은 지운다.
 */
export type DummyMerchant = { index: number; mid: string; name: string; paymentType: string }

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

/** 더미 가맹점 전체. 결제 유형은 표의 목록을 차례로 돌린다. */
export const allMerchants = (scenario: Scenario): DummyMerchant[] =>
  Array.from({ length: scenario.merchantCount }, (_, index) => ({
    index,
    mid: `TESTMID${String(index + 1).padStart(4, '0')}`,
    name: `테스트상점 ${index + 1}호점`,
    paymentType: scenario.paymentTypes[index % scenario.paymentTypes.length] ?? scenario.paymentTypes[0],
  }))

/** 더미 계층 배정: 상위 단계마다 2갈래(i번째 단계 = index의 i번째 비트). */
const segmentOf = (merchant: DummyMerchant, depth: number) => String(((merchant.index >> depth) & 1) + 1)

const underNodes = (merchants: DummyMerchant[], nodes: readonly string[]) =>
  merchants.filter((merchant) => nodes.every((seg, depth) => segmentOf(merchant, depth) === seg))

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

/** 범위 표시줄·홈 제목 글자: 고른 항목 → 1곳이면 그 가맹점 → 아니면 "전체 가맹점". 여러 곳이면 " · N곳". */
export function scopeLabel(scope: ScopeData) {
  const name =
    scope.selected?.name ?? (scope.merchants.length === 1 ? scope.merchants[0]?.name : undefined) ?? '전체 가맹점'
  return { name, count: scope.merchants.length > 1 ? ` · ${scope.merchants.length}곳` : '' }
}

/** 범위 안에서 이 기능을 쓸 수 있는 가맹점 수와 상태. 한 곳도 없으면 표의 막힘 상태. */
export function scopedFeature(scenario: Scenario, scope: ScopeData, feature: PreviewFeature): ScopedFeature {
  const spec = scenario.features[feature]
  const count = scope.merchants.filter((merchant) => merchant.index < spec.available).length
  return count > 0 ? { status: 'available', count } : { status: spec.otherwise, count: 0 }
}

/** 이 기능을 쓸 수 있는 범위 안 가맹점(결제 요청 고르기 목록). */
export const usableMerchants = (scenario: Scenario, scope: ScopeData, feature: PreviewFeature) =>
  scope.merchants.filter((merchant) => merchant.index < scenario.features[feature].available)

/** "N곳에서 쓸 수 있어요"는 범위가 여러 곳이고 쓸 수 있는 곳이 2곳 이상일 때만(규칙 하나). */
export const whereText = (scope: ScopeData, feature: ScopedFeature) =>
  feature.count > 1 && scope.merchants.length > 1 ? `${feature.count}곳에서 쓸 수 있어요` : undefined

/** 작은 숫자를 범위 비율로 줄인다(더미). */
export const scaled = (value: number, scope: ScopeData) => Math.round(value * scope.ratio)
