import type { AccessStatus, FeatureKey, FeatureStatus, LaunchKey, PaymentType } from './feature-status'

/**
 * 범위(scope): 모든 계정을 같은 모양으로 만드는 데이터 하나. 화면은 계정 종류(userType)를 모르고 이것만 본다.
 * - 가맹점 1곳 계정은 "가맹점이 1곳인 범위"일 뿐이라 고를 것이 없다(`selectable = false`).
 * - 계정마다 다른 것은 탐색 단계(levels)와 가맹점 수, 기능 상태뿐이다.
 *
 * **보안: 이 값은 표시용이다.** 범위·기능 상태로 메뉴 배지·안내·고를 수 있는 목록을 바꿀 뿐, 권한은 서버가 요청마다 토큰 기준으로
 * 다시 판단한다(남의 가맹점 id를 보내거나 막힌 기능 API를 불러도 서버가 거절). 웹 판단을 우회해도 볼 수 있는 데이터는 늘지 않는다.
 */

/** 서버가 계정에 맞춰 주는 탐색 단계. 기존 앱 이름(l1/l2/l3/gid/mid)을 그대로 키로 쓴다. 마지막은 늘 `mid`. */
export const SCOPE_LEVELS = ['l1', 'l2', 'l3', 'gid', 'mid'] as const
export type ScopeLevel = (typeof SCOPE_LEVELS)[number]

/** 사용자가 고른 범위(가장 깊이 고른 항목). `null`이면 계정 전체. */
export type ScopeSelection = { level: ScopeLevel; id: string; name: string }

/** 목록 API에 넘기는 범위(단계와 서버 불투명 id). 이름은 넘기지 않는다. 웹 주소(URL)에는 넣지 않는다(브리지 계약). */
export type ScopeFilter = { level: ScopeLevel; id: string }

export const toScopeFilter = (selected: ScopeSelection | null): ScopeFilter | undefined =>
  selected ? { level: selected.level, id: selected.id } : undefined

/** 목록·합계 API의 범위 쿼리. 단계·ID를 둘 다 보내거나 둘 다 뺀다(하나만 보내면 서버가 거절한다). */
export const scopeParams = (scope: ScopeFilter | undefined) => ({ scopeLevel: scope?.level, scopeId: scope?.id })

/**
 * 계정 범위 응답(서버 계약 전, 실제 값과 더미가 섞여 있다: `fetchAccountScope`). 기능 상태는 계정 전체 기준이다(메뉴가 쓴다).
 * - paymentTypes: 범위 안 가맹점의 결제 유형(중복 없음). "이용 불가" 이유 문구("단말기 가맹점은 쓸 수 없어요")에 쓴다.
 */
export type AccountScope = {
  /**
   * 계정 표시 이름. 전체메뉴 머리에 쓴다. 가맹점 계정이면 그 상호, 여러 곳을 보는 계정은 서버에 대표 이름이 없어 `null`이고
   * 화면이 앱 홈과 같은 "전체 가맹점"으로 보여 준다.
   */
  displayName: string | null
  levels: readonly ScopeLevel[]
  merchantCount: number
  paymentTypes: readonly PaymentType[]
  features: Record<FeatureKey, FeatureStatus>
  launchFeatures: Record<LaunchKey, boolean>
} & AccountPermissions

/** 계정 권한(가맹점의 기능 상태와 별개). 서버가 정한 값만 쓴다. 계정 종류로 판단하지 않는다. */
export type AccountPermissions = {
  /** 결제 요청(문자·카카오톡·키인)과 그 발송 내역. */
  paymentRequestAllowed: boolean
  /** 선지급. */
  prepayAllowed: boolean
}
export type AccountPermission = keyof AccountPermissions

/** 메뉴·화면 하나를 여는 조건. 없는 조건은 보지 않는다. */
export type AccessRule = {
  /** 가맹점 기능. 같은 이름의 출시 스위치도 함께 본다. */
  requires?: FeatureKey
  permission?: AccountPermission
  /** 가맹점 기능 상태는 보지 않고 출시 스위치만 볼 때(발송 내역, 가맹점 기능이 아닌 것). `false`: 서버 API가 아직 없어 스위치도 없는 것(늘 숨김). */
  launch?: LaunchKey | false
}

/** 메뉴·화면 하나의 상태. 출시 스위치 → 계정 권한 → 가맹점 기능 상태 순서로 본다. 조건이 없으면 늘 사용 가능. */
export function accessStatus(
  scope: AccountScope,
  { requires, permission, launch = requires }: AccessRule,
): AccessStatus {
  if (launch === false || (launch && !scope.launchFeatures[launch])) return 'notLaunched'
  if (permission && !scope[permission]) return 'accountNotAllowed'
  return requires ? scope.features[requires] : 'available'
}

/** 화면이 받는 범위 모양. */
export type MerchantScope = {
  /** 계정 표시 이름(`AccountScope.displayName`). */
  displayName: string | null
  levels: readonly ScopeLevel[]
  merchantCount: number
  /** 가맹점이 2곳 이상이어야 범위를 고를 수 있다. */
  selectable: boolean
  selected: ScopeSelection | null
}

export function toMerchantScope(account: AccountScope, selected: ScopeSelection | null): MerchantScope {
  const selectable = account.merchantCount > 1
  return {
    displayName: account.displayName,
    levels: account.levels,
    merchantCount: account.merchantCount,
    selectable,
    // 고를 수 없는 범위(1곳)에는 고른 값이 없다.
    selected: selectable ? selected : null,
  }
}
