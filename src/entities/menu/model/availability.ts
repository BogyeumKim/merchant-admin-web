import { resolveFeatureStatus, type FeatureStatus, type MerchantFeatureAccess } from '@/entities/merchant'

import type { MenuItem } from './catalog'

/** 기능 조건이 없는 항목(내역, 액션)은 항상 사용 가능. */
export function menuItemStatus(item: MenuItem, access: MerchantFeatureAccess): FeatureStatus {
  if (item.kind !== 'page' || !item.requires) return 'available'
  return resolveFeatureStatus(access, item.requires)
}

export type ResolvedMenuItem = { item: MenuItem; status: FeatureStatus }

/** 묶음 안에서 쓸 수 없는 항목을 아래로 보낸다(쓸 수 있는 항목끼리는 정의 순서 유지). */
export function resolveSectionItems(items: MenuItem[], access: MerchantFeatureAccess): ResolvedMenuItem[] {
  const resolved = items.map((item) => ({ item, status: menuItemStatus(item, access) }))
  return [
    ...resolved.filter((entry) => entry.status === 'available'),
    ...resolved.filter((entry) => entry.status !== 'available'),
  ]
}

/** 안내 시트에 쓸 이유. 사용 가능하면 `null`. */
export const availabilityReason = (status: FeatureStatus) => (status === 'available' ? null : status)
