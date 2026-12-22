import { accessStatus, type AccountScope, type FeatureStatus } from '@/entities/merchant'

import type { MenuItem, MenuSection } from './catalog'

export type ResolvedMenuItem = { item: MenuItem; status: FeatureStatus }
export type ResolvedMenuSection = { section: MenuSection; items: ResolvedMenuItem[] }

/**
 * 목록에 그릴 묶음과 항목(표시 전용이고 권한은 서버가 정한다, `useFeatureGate` 주석). 카탈로그 순서를 그대로 지킨다.
 * - 가맹점 기능이 꺼진 항목(미사용·이용 정지·이용 불가)은 빼지 않는다: 배지와 이유로 보여 준다.
 * - 계정이 쓸 수 없는 항목(`permission`)만 뺀다. 남는 항목이 없는 묶음은 제목도 뺀다.
 * 상태를 못 받았으면(`undefined`) 배지 없이 그리되 `permission` 항목은 뺀다: 보였다가 응답 뒤 사라지지 않게.
 */
export function resolveSections(
  sections: readonly MenuSection[],
  scope: AccountScope | undefined,
): ResolvedMenuSection[] {
  return sections
    .map((section) => ({ section, items: section.items.flatMap((item) => resolveItem(item, scope)) }))
    .filter(({ items }) => items.length > 0)
}

function resolveItem(item: MenuItem, scope: AccountScope | undefined): ResolvedMenuItem[] {
  if (item.kind !== 'page') return [{ item, status: 'available' }]
  if (!scope) return item.permission ? [] : [{ item, status: 'available' }]
  const status = accessStatus(scope, item.requires, item.permission)
  return status === 'accountNotAllowed' ? [] : [{ item, status }]
}

/** 계정 권한을 알아야 그릴 수 있는 항목. */
export const needsPermission = (item: MenuItem) => item.kind === 'page' && item.permission !== undefined

/** 막힌 이유(배지·이유 시트). 쓸 수 있으면 `null`. */
export type BlockedReason = Exclude<FeatureStatus, 'available'>
export const blockedReason = (status: FeatureStatus): BlockedReason | null => (status === 'available' ? null : status)
