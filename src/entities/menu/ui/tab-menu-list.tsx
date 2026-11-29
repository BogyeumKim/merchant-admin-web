import { useMerchantFeatureAccessData } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { ErrorState } from '@/shared/ui/error-state'

import { availabilityReason, resolveSectionItems } from '../model/availability'
import { MENU_CATALOG, menuItemPath, type ActionMenuItem, type TabId } from '../model/catalog'
import { useOpenUnavailableSheet } from '../model/unavailable-sheet-store'

import { MenuRow } from './menu-row'

type TabMenuListProps = {
  tab: TabId
  /** 액션 항목(로그아웃 등)을 눌렀을 때. */
  onAction?: (action: ActionMenuItem['action']) => void
}

/** 탭 루트의 메뉴 목록. 정의는 `MENU_CATALOG`, 사용 여부는 가맹점 기능 상태로 정한다. */
export function TabMenuList({ tab, onAction }: TabMenuListProps) {
  const t = useT()
  const { data: access, error, refetch } = useMerchantFeatureAccessData()
  const openUnavailableSheet = useOpenUnavailableSheet()

  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  // 100ms 안쪽 로딩은 표시하지 않는다(깜빡임 방지). 기능 상태 없이 그리면 흐림 여부가 바뀌어 보인다.
  if (!access) return null

  return (
    <div className="flex flex-col gap-2">
      {MENU_CATALOG[tab].sections.map((section) => (
        <section key={section.id} aria-labelledby={section.titleKey ? `section-${section.id}` : undefined}>
          {section.titleKey && (
            <h2 id={`section-${section.id}`} className="px-gutter pt-4 pb-1 text-sm font-medium text-muted-foreground">
              {t(section.titleKey)}
            </h2>
          )}
          <ul>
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
          </ul>
        </section>
      ))}
    </div>
  )
}
