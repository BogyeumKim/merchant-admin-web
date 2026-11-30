import { useAccountScopeData } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { CardGrid, Section } from '@/shared/ui/card'
import { ErrorState } from '@/shared/ui/error-state'
import { RowList } from '@/shared/ui/list-row'

import { blockedReason, resolveSections } from '../model/availability'
import { MENU_CATALOG, menuItemPath, type ActionMenuItem, type TabId } from '../model/catalog'
import { useOpenUnavailableSheet } from '../model/unavailable-sheet-store'

import { MenuRow } from './menu-row'

type TabMenuListProps = {
  tab: TabId
  /** 액션 항목(로그아웃 등)을 눌렀을 때. */
  onAction?: (action: ActionMenuItem['action']) => void
}

/**
 * 탭 루트의 메뉴 목록. 묶음 하나 = 카드 하나. 정의는 `MENU_CATALOG`, 모양은 기능 상태로만 정한다
 * (사용: 화면 이동 / 막힘: 배지 + 이유 시트). 아무 항목도 숨기지 않고, 계정 종류를 보지 않는다.
 */
export function TabMenuList({ tab, onAction }: TabMenuListProps) {
  const t = useT()
  const { data: scope, error, refetch } = useAccountScopeData()
  const openUnavailableSheet = useOpenUnavailableSheet()

  // 오류·로딩 때도 격자는 둔다: 격자가 빠지면 `Page` 폭 상한이 좁아져 응답 전후로 큰 제목이 옆으로 움직인다.
  if (error) {
    return (
      <CardGrid>
        <ErrorState className="col-span-full" error={error} onRetry={() => void refetch()} />
      </CardGrid>
    )
  }
  // 기능 상태 없이 그리면 배지가 늦게 붙어 보인다. 더미는 즉시 응답이라 로딩 표시를 두지 않는다.
  if (!scope) return <CardGrid />

  return (
    // 폰은 1칸, 펼친 폴더블은 2칸(큰 글씨면 1칸). 규칙은 `CardGrid` 한 곳에 있어 세 탭 루트가 같이 따른다.
    // 위아래 묶음 사이 32: 묶음 제목과 카드 사이(8)·행 사이(구분선)보다 확실히 넓게 둬 묶음이 갈라져 보이게 한다.
    <CardGrid>
      {resolveSections(MENU_CATALOG[tab].sections, scope.features).map(({ section, items }) => (
        <Section key={section.id} title={section.titleKey && t(section.titleKey)} padding="list">
          <RowList>
            {items.map(({ item, status }) => {
              const reason = blockedReason(status)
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
    </CardGrid>
  )
}
