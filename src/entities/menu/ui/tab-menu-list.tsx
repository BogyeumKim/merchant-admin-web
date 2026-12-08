import type { ComponentProps, ComponentType } from 'react'
import { SearchX } from 'lucide-react'

import { useAccountScopeData } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Card, CardGrid, Section, SectionColumn } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { Skeleton, SkeletonText } from '@/shared/ui/skeleton'

import { blockedReason, resolveSections, type ResolvedMenuItem } from '../model/availability'
import {
  MENU_CATALOG,
  menuItemPath,
  type ActionMenuItem,
  type MenuSection,
  type TabId,
  type TabMenuLayout,
} from '../model/catalog'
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

  // 기능 상태가 오기 전에는 같은 배치의 스켈레톤을 둔다(모든 탭 같은 규칙). 행 보조 줄은 기능 상태로 정해진다(없음 · 키워드 ·
  // 막힘 배지 · 배지 + 이유 문장)라 응답 전에 실제 행을 그리면 막힌 행이 응답과 함께 자라며 아래 행·묶음을 밀어 냈다
  // (Android 실기기 0.7초에 6px, 이유 문장이 붙는 행은 더). 응답 전 높이를 미리 맞출 방법이 없으므로 스켈레톤을 통째로 바꾼다.
  // 기능 상태를 못 받았으면(오류) 기다리지 않고 카탈로그 그대로(배지 없이) 그리고 위에 "불러오지 못했어요 ↻" 한 줄만 둔다.
  // 응답 전에 직접 연 화면은 `FeatureGate`가 다시 판단한다.
  if (isPending) return <MenuListSkeleton layout={MENU_CATALOG[tab].layout} sections={MENU_CATALOG[tab].sections} />

  const sections = resolveSections(MENU_CATALOG[tab].sections, scope?.features)
  const matches =
    needle === '' ? [] : sections.flatMap(({ items }) => items).filter(({ item }) => menuItemMatches(item, needle, t))

  return (
    // 폰은 두 배치 모두 1칸. 넓은 화면은 `grid`만 2칸(글씨가 커져 자리가 모자라면 카드가 아래로 내려감), `list`는 폭을 채운 한 열.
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

/**
 * 메뉴 목록 첫 로딩: 실제 목록과 같은 컨테이너·묶음 제목·묶음별 행 수(카탈로그)에 자리표시 행을 채운다.
 * 키워드가 있는 항목만 보조 줄 자리를 둔다(실제 행과 같은 모양). 실제 목록과 다른 컴포넌트라 응답이 오면 통째로 바뀐다.
 */
function MenuListSkeleton({ layout, sections }: { layout: TabMenuLayout; sections: readonly MenuSection[] }) {
  const t = useT()
  const Container = LAYOUT_CONTAINER[layout]
  return (
    <Container aria-busy>
      <p role="status" className="sr-only">
        {t('common.loading')}
      </p>
      {sections.map((section) => (
        <div key={section.id} aria-hidden className="contents">
          <Section title={section.titleKey && t(section.titleKey)} padding="list">
            <RowList>
              {section.items.map((item) => (
                <li key={item.id}>
                  <ListRow
                    leading={<Skeleton className="size-10" />}
                    title={<SkeletonText className="w-32" />}
                    description={item.keywords && <SkeletonText size="sm" className="w-24" />}
                  />
                </li>
              ))}
            </RowList>
          </Section>
        </div>
      ))}
    </Container>
  )
}
