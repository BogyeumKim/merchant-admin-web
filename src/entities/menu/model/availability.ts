import type { AccountFeature, AccountFeatures, FeatureStatus } from '@/entities/merchant'

import type { MenuItem, MenuSection } from './catalog'

const ALWAYS_AVAILABLE: AccountFeature = { status: 'available', availableCount: null }

/** 기능 조건이 없는 항목(거래 실패 내역, 액션 등)은 늘 사용 가능. 상태 계산은 `resolveAccountFeature`가 이미 했다. */
export function menuItemFeature(item: MenuItem, account: AccountFeatures): AccountFeature {
  if (item.kind !== 'page' || !item.requires) return ALWAYS_AVAILABLE
  return account.features[item.requires]
}

export type ResolvedMenuItem = { item: MenuItem; feature: AccountFeature }
export type ResolvedMenuSection = { section: MenuSection; items: ResolvedMenuItem[] }

/**
 * 목록에 그릴 묶음과 항목. 카탈로그 순서를 그대로 지킨다(쓸 수 없는 항목을 아래로 보내지 않는다).
 * - 대시보드 카드가 대신 그리는 항목(`placement: 'dashboard'`)과 notApplicable 항목은 뺀다.
 * - 그래서 빈 묶음은 제목째 뺀다(단말기 가맹점의 "거래 요청" 묶음 등).
 */
export function resolveVisibleSections(sections: MenuSection[], account: AccountFeatures): ResolvedMenuSection[] {
  return sections
    .map((section) => ({
      section,
      items: section.items
        .filter((item) => item.kind !== 'page' || item.placement !== 'dashboard')
        .map((item) => ({ item, feature: menuItemFeature(item, account) }))
        .filter(({ feature }) => feature.status !== 'notApplicable'),
    }))
    .filter(({ items }) => items.length > 0)
}

/** 흐리게 + 안내 시트를 띄울 이유. 쓸 수 있으면 `null`. (notApplicable은 목록에 없지만 직접 연 화면은 `FeatureGate`가 맡는다.) */
export type BlockedReason = Exclude<FeatureStatus, 'available'>
export const blockedReason = (status: FeatureStatus): BlockedReason | null => (status === 'available' ? null : status)
