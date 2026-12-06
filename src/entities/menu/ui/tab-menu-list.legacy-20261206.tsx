import type { ComponentProps, ComponentType } from 'react'

import { useAccountScopeData } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { CardGrid, Section } from '@/shared/ui/card'
import { ErrorState } from '@/shared/ui/error-state.legacy-20261207'
import { RowList } from '@/shared/ui/list-row'

import { blockedReason, resolveSections } from '../model/availability'
import { MENU_CATALOG, menuItemPath, type ActionMenuItem, type TabId, type TabMenuLayout } from '../model/catalog'
import { useOpenUnavailableSheet } from '../model/unavailable-sheet-store'

import { MenuRow } from './menu-row.legacy-20261206'

type TabMenuListProps = {
  tab: TabId
  /** 액션 항목(로그아웃 등)을 눌렀을 때. */
  onAction?: (action: ActionMenuItem['action']) => void
}

/** 읽기 폭 한 열. 묶음 사이 간격은 `CardGrid`의 행 간격(32)과 같아 폰에서는 두 배치가 똑같이 보인다. */
function SectionStack(props: ComponentProps<'div'>) {
  return <div className="flex flex-col gap-8" {...props} />
}

/** 배치는 카탈로그 `layout` 값으로만 고른다(탭 id로 분기하지 않는다). */
const LAYOUT_CONTAINER: Record<TabMenuLayout, ComponentType<ComponentProps<'div'>>> = {
  grid: CardGrid,
  list: SectionStack,
}

/**
 * 탭 루트의 메뉴 목록. 묶음 하나 = 카드 하나. 정의는 `MENU_CATALOG`, 모양은 기능 상태로만 정한다
 * (사용: 화면 이동 / 막힘: 배지 + 이유 시트). 아무 항목도 숨기지 않고, 계정 종류를 보지 않는다.
 */
export function TabMenuList({ tab, onAction }: TabMenuListProps) {
  const t = useT()
  const { data: scope, error, refetch } = useAccountScopeData()
  const openUnavailableSheet = useOpenUnavailableSheet()
  const Container = LAYOUT_CONTAINER[MENU_CATALOG[tab].layout]

  // 오류·로딩 때도 같은 컨테이너를 둔다: 격자가 빠지면 `Page` 폭 상한이 좁아져 응답 전후로 큰 제목이 옆으로 움직인다.
  if (error) {
    return (
      <Container>
        <ErrorState className="col-span-full" error={error} onRetry={() => void refetch()} />
      </Container>
    )
  }
  // 기능 상태 없이 그리면 배지가 늦게 붙어 보인다. 더미는 즉시 응답이라 로딩 표시를 두지 않는다.
  if (!scope) return <Container />

  return (
    // 폰은 두 배치 모두 1칸. 넓은 화면은 `grid`만 2칸(글씨가 커져 자리가 모자라면 카드가 아래로 내려감), `list`는 읽기 폭 한 열.
    // 위아래 묶음 사이 32: 묶음 제목과 카드 사이(8)·행 사이(구분선)보다 확실히 넓게 둬 묶음이 갈라져 보이게 한다.
    <Container>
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
    </Container>
  )
}
