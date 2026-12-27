import { accessStatus, type AccountScope, type FeatureStatus } from '@/entities/merchant'

import type { MenuItem, MenuSection, PageMenuItem } from './catalog'

export type ResolvedMenuItem = { item: MenuItem; status: FeatureStatus }
export type ResolvedMenuSection = { section: MenuSection; items: ResolvedMenuItem[] }

/**
 * 목록에 그릴 묶음과 항목(표시 전용이고 권한은 서버가 정한다, `useFeatureGate` 주석). 카탈로그 순서를 그대로 지킨다.
 * - 가맹점 기능이 꺼진 항목(미사용·이용 정지·이용 불가)은 빼지 않는다: 배지와 이유로 보여 준다.
 * - 계정이 쓸 수 없는 항목(`permission`)과 아직 열지 않은 항목(`launch`), 주소가 없는 외부 링크는 뺀다. 남는 항목이 없는 묶음은 제목도 뺀다.
 * 상태를 모르면(`undefined`: 응답 전·실패) 조건이 있는 항목을 모두 뺀다: 보였다가 응답 뒤 사라지지 않게.
 */
export function resolveSections(
  sections: readonly MenuSection[],
  scope: AccountScope | undefined,
  kakaoChannelUrl?: string,
): ResolvedMenuSection[] {
  return sections
    .map((section) => ({ section, items: section.items.flatMap((item) => resolveItem(item, scope, kakaoChannelUrl)) }))
    .filter(({ items }) => items.length > 0)
}

function resolveItem(item: MenuItem, scope: AccountScope | undefined, kakaoChannelUrl?: string): ResolvedMenuItem[] {
  if (item.kind === 'external')
    return kakaoChannelUrl ? [{ item: { ...item, href: kakaoChannelUrl }, status: 'available' }] : []
  if (item.kind === 'action') {
    // 앱 설정의 알림 줄도 같은 스위치로 숨는다. 없는 설정을 키워드로 알리지 않는다.
    const keywords = item.keywords?.filter(
      (key) => key !== 'menuKeyword.notifications' || scope?.launchFeatures.notifications,
    )
    return [{ item: { ...item, keywords }, status: 'available' }]
  }
  if (!isConditional(item)) return [{ item, status: 'available' }]
  const status = scope ? accessStatus(scope, item) : 'notLaunched'
  return status === 'accountNotAllowed' || status === 'notLaunched' ? [] : [{ item, status }]
}

/** 계정 범위 응답(기능 상태·권한·출시 스위치)을 알아야 그릴 수 있는 항목. */
export const isConditional = (item: MenuItem): item is PageMenuItem =>
  item.kind === 'page' && (item.requires ?? item.permission ?? item.launch) !== undefined

/** 막힌 이유(배지·이유 시트). 쓸 수 있으면 `null`. */
export type BlockedReason = Exclude<FeatureStatus, 'available'>
export const blockedReason = (status: FeatureStatus): BlockedReason | null => (status === 'available' ? null : status)
