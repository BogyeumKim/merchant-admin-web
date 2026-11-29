import { useAccountFeaturesData } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Section } from '@/shared/ui/card'
import { ErrorState } from '@/shared/ui/error-state'
import { RowList } from '@/shared/ui/list-row'

import { blockedReason, resolveVisibleSections } from '../model/availability'
import { MENU_CATALOG, menuItemPath, type ActionMenuItem, type TabId } from '../model/catalog'
import { useOpenUnavailableSheet } from '../model/unavailable-sheet-store'

import { MenuRow } from './menu-row'

type TabMenuListProps = {
  tab: TabId
  /** 액션 항목(로그아웃 등)을 눌렀을 때. */
  onAction?: (action: ActionMenuItem['action']) => void
}

/**
 * 탭 루트의 메뉴 목록. 묶음 하나 = 카드 하나. 정의는 `MENU_CATALOG`, 노출은 계정 기능 상태로 정한다:
 * notApplicable은 숨기고(빈 묶음은 제목째), unavailable·suspended는 흐리게 + 안내 시트.
 * 대시보드 카드가 대신 그리는 항목(`placement: 'dashboard'`)은 그리지 않는다.
 */
export function TabMenuList({ tab, onAction }: TabMenuListProps) {
  const t = useT()
  const { data: account, error, refetch } = useAccountFeaturesData()
  const openUnavailableSheet = useOpenUnavailableSheet()

  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  // 기능 상태 없이 그리면 흐림·숨김이 바뀌어 보인다. 더미는 즉시 응답이라 로딩 표시를 두지 않는다.
  if (!account) return null

  return (
    // 묶음 사이 32: 묶음 제목과 카드 사이(8)·행 사이(구분선)보다 확실히 넓게 둬 묶음이 갈라져 보이게 한다.
    <div className="flex flex-col gap-8">
      {resolveVisibleSections(MENU_CATALOG[tab].sections, account).map(({ section, items }) => (
        <Section key={section.id} title={section.titleKey && t(section.titleKey)} padding="list">
          <RowList>
            {items.map(({ item, feature }) => {
              const reason = blockedReason(feature.status)
              return (
                <li key={item.id}>
                  <MenuRow
                    item={item}
                    feature={feature}
                    to={item.kind === 'page' ? menuItemPath(tab, item) : undefined}
                    onPress={() => {
                      // notApplicable은 이미 목록에서 빠졌다.
                      if (reason === 'unavailable' || reason === 'suspended')
                        openUnavailableSheet(item.titleKey, reason)
                      else if (item.kind === 'action') onAction?.(item.action)
                    }}
                  />
                </li>
              )
            })}
          </RowList>
        </Section>
      ))}
    </div>
  )
}
