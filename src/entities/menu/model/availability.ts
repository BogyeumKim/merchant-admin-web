import { accessStatus, type AccessStatus, type AccountScope } from '@/entities/merchant'

import type { MenuItem, MenuSection } from './catalog'

/**
 * 메뉴 항목의 표시 상태(배지·이유 시트). 표시 전용이고 권한은 서버가 정한다(`useFeatureGate` 주석).
 * 기능 조건이 없는 항목(거래내역·실패 내역, 액션 등)은 늘 사용 가능.
 */
function menuItemStatus(item: MenuItem, scope: AccountScope): AccessStatus {
  if (item.kind !== 'page' || !item.requires) return 'available'
  return accessStatus(scope, item.requires, item.sendsPaymentRequest)
}

export type ResolvedMenuItem = { item: MenuItem; status: AccessStatus }
export type ResolvedMenuSection = { section: MenuSection; items: ResolvedMenuItem[] }

/**
 * 목록에 그릴 묶음과 항목. 카탈로그 순서를 그대로 지키고 아무것도 빼지 않는다
 * (쓸 수 없는 항목을 숨기거나 아래로 보내지 않는다. 그래서 묶음이 비어 사라지는 일도 없다).
 * 기능 상태를 못 받았으면(`undefined`) 배지 없이 그린다: 막힘 판단은 화면 안 `FeatureGate`가 다시 한다.
 */
export function resolveSections(
  sections: readonly MenuSection[],
  scope: AccountScope | undefined,
): ResolvedMenuSection[] {
  return sections.map((section) => ({
    section,
    items: section.items.map((item) => ({
      item,
      status: scope ? menuItemStatus(item, scope) : 'available',
    })),
  }))
}

/** 막힌 이유(배지·이유 시트). 쓸 수 있으면 `null`. */
export type BlockedReason = Exclude<AccessStatus, 'available'>
export const blockedReason = (status: AccessStatus): BlockedReason | null => (status === 'available' ? null : status)
