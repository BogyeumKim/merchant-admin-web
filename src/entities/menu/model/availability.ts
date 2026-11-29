import { resolveFeatureStatus, type FeatureStatus, type MerchantFeatureAccess } from '@/entities/merchant'

import type { MenuItem } from './catalog'

/** 기능 조건이 없는 항목(현금영수증 발행 내역, 액션 등)은 항상 사용 가능. */
export function menuItemStatus(item: MenuItem, access: MerchantFeatureAccess): FeatureStatus {
  if (item.kind !== 'page' || !item.requires) return 'available'
  return resolveFeatureStatus(access, item.requires)
}

export type ResolvedMenuItem = { item: MenuItem; status: FeatureStatus }

/**
 * 묶음의 항목과 사용 여부. 카탈로그 순서를 그대로 지킨다(미사용 항목을 아래로 보내지 않는다):
 * 문자·카카오톡 묶음이 늘 "요청하기 → 발송 내역" 같은 순서로 보여야 한다.
 */
export function resolveSectionItems(items: MenuItem[], access: MerchantFeatureAccess): ResolvedMenuItem[] {
  return items.map((item) => ({ item, status: menuItemStatus(item, access) }))
}

/** 안내 시트에 쓸 이유. 사용 가능하면 `null`. */
export const availabilityReason = (status: FeatureStatus) => (status === 'available' ? null : status)
