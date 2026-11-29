import { useMerchantFeatureAccessData } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Section } from '@/shared/ui/card'
import { ErrorState } from '@/shared/ui/error-state'
import { RowList } from '@/shared/ui/list-row'

import { availabilityReason, resolveSectionItems } from '../model/availability'
import { MENU_CATALOG, menuItemPath, type ActionMenuItem, type TabId } from '../model/catalog'
import { useOpenUnavailableSheet } from '../model/unavailable-sheet-store'

import { MenuRow } from './menu-row'

type TabMenuListProps = {
  tab: TabId
  /** 액션 항목(로그아웃 등)을 눌렀을 때. */
  onAction?: (action: ActionMenuItem['action']) => void
}

/** 탭 루트의 메뉴 목록. 묶음 하나 = 카드 하나. 정의는 `MENU_CATALOG`, 사용 여부는 가맹점 기능 상태로 정한다. */
export function TabMenuList({ tab, onAction }: TabMenuListProps) {
  const t = useT()
  const { data: access, error, refetch } = useMerchantFeatureAccessData()
  const openUnavailableSheet = useOpenUnavailableSheet()

  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  // 기능 상태 없이 그리면 흐림 여부가 바뀌어 보인다. 지금은 즉시 응답(더미)이라 로딩 표시를 두지 않는다.
  if (!access) return null

  return (
    // 묶음 사이 32: 묶음 제목과 카드 사이(8)·행 사이(구분선)보다 확실히 넓게 둬 묶음이 갈라져 보이게 한다.
    <div className="flex flex-col gap-8">
      {MENU_CATALOG[tab].sections.map((section) => (
        <Section key={section.id} title={section.titleKey && t(section.titleKey)} padding="list">
          <RowList>
            {resolveSectionItems(section.items, access).map(({ item, status }) => {
              const reason = availabilityReason(status)
              return (
                <li key={item.id}>
                  <MenuRow
                    item={item}
                    status={status}
                    to={item.kind === 'page' ? menuItemPath(tab, item) : undefined}
                    onPress={() => {
                      if (reason) openUnavailableSheet(item.titleKey, reason)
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
