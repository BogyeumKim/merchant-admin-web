import type { ComponentProps, ComponentType } from 'react'
import { SearchX } from 'lucide-react'

import { useAccountScopeData } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Card, CardGrid, Section, SectionColumn } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { RowList } from '@/shared/ui/list-row'
import { RefreshStatus } from '@/shared/ui/refresh-status'

import { blockedReason, resolveSections, type ResolvedMenuItem } from '../model/availability'
import { MENU_CATALOG, menuItemPath, type ActionMenuItem, type TabId, type TabMenuLayout } from '../model/catalog'
import { menuItemMatches, normalizeMenuQuery } from '../model/menu-search'
import { useOpenUnavailableSheet } from '../model/unavailable-sheet-store'

import { MenuRow } from './menu-row'

type TabMenuListProps = {
  tab: TabId
  /** 메뉴 검색어(입력 그대로). 비어 있으면 묶음 목록, 있으면 같은 행 모양의 결과 카드 하나(또는 결과 없음). */
  query?: string
  /** 액션 항목(로그아웃 등)을 눌렀을 때. */
  onAction?: (action: ActionMenuItem['action']) => void
}

/** 배치는 카탈로그 `layout` 값으로만 고른다(탭 id로 분기하지 않는다). */
const LAYOUT_CONTAINER: Record<TabMenuLayout, ComponentType<ComponentProps<'div'>>> = {
  grid: CardGrid,
  list: SectionColumn,
}

/**
 * 탭 루트의 메뉴 목록. 묶음 하나 = 카드 하나. 정의는 `MENU_CATALOG`, 모양은 기능 상태로만 정한다
 * (사용: 화면 이동 / 막힘: 배지 + 이유 시트). 아무 항목도 숨기지 않고, 계정 종류를 보지 않는다.
 * 검색어가 있으면 같은 행을 카탈로그 순서 그대로 한 카드에 모은다(막힌 항목도 같은 배지로 나온다).
 */
export function TabMenuList({ tab, query = '', onAction }: TabMenuListProps) {
  const t = useT()
  const { data: scope, error, isPending, dataUpdatedAt, isFetching, refetch } = useAccountScopeData()
  const Container = LAYOUT_CONTAINER[MENU_CATALOG[tab].layout]
  const needle = normalizeMenuQuery(query)

  // 기능 상태 없이 그리면 배지가 늦게 붙어 보인다. 더미는 즉시 응답이라 로딩 표시를 두지 않는다.
  // 로딩 때도 같은 컨테이너를 둔다: 격자가 빠지면 `Page` 폭 상한이 좁아져 응답 전후로 큰 제목이 옆으로 움직인다.
  // 기능 상태를 따르는 항목이 하나도 없는 탭(전체메뉴)은 붙을 배지가 없으므로 기다리지 않고 바로 그린다(응답이 늦어도 목록이 비지 않게).
  if (
    isPending &&
    MENU_CATALOG[tab].sections.some(({ items }) =>
      items.some((item) => item.kind === 'page' && item.requires !== undefined),
    )
  ) {
    return <Container />
  }

  // 기능 상태를 못 받았어도 메뉴는 카탈로그 그대로(배지 없이) 그리고 위에 "불러오지 못했어요 ↻" 한 줄만 둔다.
  // 막힌 메뉴인지는 화면에 들어간 뒤 `FeatureGate`가 판단한다.
  const sections = resolveSections(MENU_CATALOG[tab].sections, scope?.features)
  const matches =
    needle === '' ? [] : sections.flatMap(({ items }) => items).filter(({ item }) => menuItemMatches(item, needle, t))

  return (
    // 폰은 두 배치 모두 1칸. 넓은 화면은 `grid`만 2칸(글씨가 커져 자리가 모자라면 카드가 아래로 내려감), `list`는 읽기 폭 한 열.
    // 두 배치 모두 `Page` 폭 상한·왼쪽 끝이 같다(탭을 옮겨도 제목·카드 왼쪽 끝이 그 자리).
    // 위아래 묶음 사이 32: 묶음 제목과 카드 사이(8)·행 사이(구분선)보다 확실히 넓게 둬 묶음이 갈라져 보이게 한다.
    <Container>
      {error && (
        <RefreshStatus
          className="col-span-full -mb-4 px-1"
          updatedAt={dataUpdatedAt}
          refreshing={isFetching}
          failed
          onRefresh={() => void refetch()}
        />
      )}
      {/* 결과 수를 스크린리더에 알린다. 늘 붙여 둬야 글자가 바뀔 때 읽힌다. */}
      <p role="status" className="sr-only">
        {needle === '' ? '' : t('menuSearch.resultCount', { count: matches.length })}
      </p>
      {needle === '' ? (
        sections.map(({ section, items }) => (
          <Section key={section.id} title={section.titleKey && t(section.titleKey)} padding="list">
            <MenuRows tab={tab} items={items} onAction={onAction} />
          </Section>
        ))
      ) : matches.length > 0 ? (
        <Card padding="list">
          <MenuRows tab={tab} items={matches} onAction={onAction} />
        </Card>
      ) : (
        <Card padding="none">
          <EmptyState
            icon={SearchX}
            title={t('menuSearch.empty', { query: query.trim() })}
            description={t('menuSearch.emptyHint')}
          />
        </Card>
      )}
    </Container>
  )
}

function MenuRows({
  tab,
  items,
  onAction,
}: {
  tab: TabId
  items: readonly ResolvedMenuItem[]
  onAction: TabMenuListProps['onAction']
}) {
  const openUnavailableSheet = useOpenUnavailableSheet()
  return (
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
  )
}
