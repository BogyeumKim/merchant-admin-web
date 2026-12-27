import { useRef, useState, type RefObject } from 'react'
import { BuildingMultiple24Regular } from '@fluentui/react-icons/headless/svg/building-multiple'
import { Checkmark24Filled } from '@fluentui/react-icons/headless/svg/checkmark'
import { ChevronLeft24Regular } from '@fluentui/react-icons/headless/svg/chevron-left'

import {
  merchantDisplayName,
  MerchantResults,
  MerchantSearchField,
  SCOPE_NODE_MAX_SIZE,
  useScopeNodesData,
  type MerchantListItem,
  type ScopeLevel,
  type ScopeNode,
  type ScopeSelection,
} from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { formatNumber } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { SHEET_FOOTER_CLASS, SHEET_HEADER_CLASS, SHEET_TITLE_CLASS, SheetCloseButton } from '@/shared/ui/bottom-sheet'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import type { BadgeIcon } from '@/shared/ui/icon-badge'
import { ToolIcon } from '@/shared/ui/tool-icon'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/shared/ui/sheet'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { PillTabsList, PillTabsTrigger } from '@/shared/ui/pill-tabs'
import { Tabs, TabsContent } from '@/shared/ui/tabs'

/** 목록 자리 여백. 단계 탭 패널(TabsContent)은 원본이 글자를 text-sm으로 줄이므로 시트 본문 크기로 되돌린다. */
const LIST_AREA_CLASS = 'px-4 pt-1 pb-4 text-base'

const LEVEL_LABEL = {
  l1: 'txList.level.l1',
  l2: 'txList.level.l2',
  l3: 'txList.level.l3',
  gid: 'txList.level.gid',
  mid: 'txList.level.mid',
} as const satisfies Record<ScopeLevel, string>

type ScopeStepProps = {
  /** 서버가 계정에 맞춰 준 탐색 단계(마지막은 늘 가맹점). 계정 종류는 보지 않고 이 배열만 탭으로 그린다. */
  levels: readonly ScopeLevel[]
  /** 필터 시트 초안의 범위 */
  value: ScopeSelection | null
  titleRef: RefObject<HTMLHeadingElement | null>
  /**
   * 고르지 않고 조건 화면으로 돌아간다(이 단계의 선택은 버린다).
   * 없으면 이 단계가 시트 전부다(`ScopePicker`): [뒤로]를 두지 않고 닫기는 X로만 한다.
   */
  onBack?: () => void
  /** 고른 범위를 초안에 넣고 조건 화면으로 돌아간다. */
  onDone: (scope: ScopeSelection | null) => void
}

/**
 * 필터 시트 안의 가맹점 단계(시트를 겹쳐 열지 않는다). 구성: [지금 고른 범위 → 검색칸 → 단계 탭(기본 글자 크기에서만 고정)] → [목록] + [고정 하단 버튼].
 * - 목록은 둘 중 하나다. 공용 가맹점 검색 결과(서버 검색·50개씩 무한 스크롤): 검색어가 있을 때, 또는 위 단계를 고르지 않은
 *   가맹점 탭(단계가 가맹점뿐인 계정 포함)일 때. 그 밖에는 단계 목록("전체" + 50개까지).
 *   가맹점 검색 API에는 상위 단계 조건이 없어서, 상위 단계 아래 가맹점은 단계 목록으로 보여 준다.
 * - 검색 중에는 단계 탭을 숨긴다(검색은 계정 전체 가맹점에서 찾는다). 검색어를 지우면 보던 탭으로 돌아온다.
 * - 단계 탭은 잠그지 않는다: 위 단계를 고르지 않았으면 그 단계 항목을 계정 전체에서 보여 준다.
 *   중간 단계는 건너뛸 수 있다: 딜러를 고른 뒤 [가맹점] 탭을 누르면 그 딜러 아래 모든 가맹점(그룹 무관), [그룹] 탭이면 그 딜러 아래 그룹.
 * - 상위 단계 항목을 고르면 다음 단계 탭으로 넘어가고, 가맹점을 고르면 바로 조건 화면으로 돌아간다(적용 전까지 초안).
 */
export function ScopeStep({ levels, value, titleRef, onBack, onDone }: ScopeStepProps) {
  const t = useT()
  const [draft, setDraft] = useState<ScopeSelection | null>(value)
  const [tab, setTab] = useState(() => Math.max(0, value ? levels.indexOf(value.level) : 0))
  // 이 단계에서 위에서부터 고른 상위 단계 항목들. 탭 i의 부모는 i보다 위 단계에서 마지막으로 고른 항목이다.
  // 이미 상위 단계 항목(예: 딜러)을 고른 채로 다시 열어도 아래 탭(그룹·가맹점)은 그 항목 아래만 보이게 처음부터 넣어 둔다.
  const [trail, setTrail] = useState<ScopeSelection[]>(() => (value && value.level !== 'mid' ? [value] : []))
  const [keyword, setKeyword] = useState('')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  // 검색 결과의 무한 스크롤은 화면이 아니라 이 시트 본문 스크롤을 기준으로 미리 불러온다.
  const bodyRef = useRef<HTMLDivElement>(null)

  const level = levels[tab] ?? 'mid'
  const parent = trail.filter((item) => levels.indexOf(item.level) < tab).at(-1)
  const searching = keyword.trim() !== ''
  const showMerchantResults = searching || (level === 'mid' && !parent)
  const showTabs = levels.length > 1 && !searching

  // 탭 클릭·방향키(Radix Tabs가 포커스를 옮기고 고른다)와 항목을 골라 다음 단계로 넘어갈 때 모두 여기로 온다.
  const moveTab = (next: number, focus = false) => {
    setTab(next)
    const el = tabRefs.current[next]
    // 탭 줄은 가로로만 넘어간다. 고른 탭이 보이도록 탭 줄 안에서만 스크롤한다.
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (focus) el?.focus()
  }

  const chooseMerchant = (merchant: MerchantListItem) =>
    onDone({ level: 'mid', id: merchant.merchantId, name: merchantDisplayName(merchant) })
  const choose = (node: ScopeNode) => {
    const selection: ScopeSelection = { level: node.level, id: node.id, name: node.name }
    if (node.level === 'mid') {
      onDone(selection)
      return
    }
    setDraft(selection)
    setTrail([...trail.filter((item) => levels.indexOf(item.level) < tab), selection])
    // 고른 행이 사라지므로 다음 탭으로 포커스를 옮긴다.
    moveTab(Math.min(tab + 1, levels.length - 1), true)
  }
  // "전체": 이 단계에서는 좁히지 않는다 = 부모 범위(없으면 계정 전체).
  const chooseAll = () => setDraft(parent ?? null)

  const allName = parent ? t('txList.scope.allUnder', { name: parent.name }) : t('txList.scope.all')
  const allSelected = parent ? draft?.level === parent.level && draft.id === parent.id : draft === null

  const list = showMerchantResults ? (
    <MerchantResults
      keyword={keyword}
      selectedId={draft?.level === 'mid' ? draft.id : null}
      onSelect={chooseMerchant}
      scrollRoot={bodyRef}
      // 본문 px-4 + px-2 = 머리 글자(px-6)와 같은 24px.
      countClassName="px-2"
      leadingRow={
        <li>
          {/* 검색 결과 줄에는 가맹점 그림이 있어 "전체"에도 둔다(글자 시작 자리가 같게). */}
          <ScopeOption icon={BuildingMultiple24Regular} name={allName} selected={allSelected} onPress={chooseAll} />
        </li>
      }
    />
  ) : (
    <LevelList
      level={level}
      parent={parent}
      draft={draft}
      allName={allName}
      allSelected={allSelected}
      onChooseAll={chooseAll}
      onChoose={choose}
    />
  )

  return (
    <>
      <SheetHeader className={SHEET_HEADER_CLASS}>
        {onBack && (
          <Button
            variant="ghost"
            size="icon"
            className="-ml-3 shrink-0"
            aria-label={t('txList.scope.back')}
            onClick={onBack}
          >
            <ToolIcon icon={ChevronLeft24Regular} />
          </Button>
        )}
        <SheetTitle ref={titleRef} tabIndex={-1} className={SHEET_TITLE_CLASS}>
          {t('txList.section.merchant')}
        </SheetTitle>
        <SheetCloseButton />
        <SheetDescription className="sr-only">
          {t(onBack ? 'txList.scope.description' : 'txList.scope.pickDescription')}
        </SheetDescription>
      </SheetHeader>

      <div ref={bodyRef} className="@container min-h-0 flex-1 animate-pane-enter overflow-y-auto overscroll-contain">
        {/* 단계 탭(머리)과 그 패널(목록)을 함께 감싼다. 원본 Tabs의 세로 flex·간격은 풀어 배치를 그대로 둔다. */}
        <Tabs
          value={level}
          onValueChange={(next) => moveTab(levels.findIndex((item) => item === next))}
          className="block"
        >
          {/*
            지금 고른 범위·검색칸·단계 탭은 기본 글자 크기에서만 목록을 내려도 시트 위에 붙어 있다.
            큰 글씨에서는 이 머리가 시트 대부분을 차지하므로 고정을 풀고 목록과 함께 스크롤한다.
            판단은 공용 ListRow처럼 컨테이너 폭을 rem으로 잰다(글자가 커질수록 같은 화면도 rem으로는 좁아진다).
            375px 화면에서 기본(100%)은 23.4rem, 112.5%부터 22rem 아래.
          */}
          <div className="top-0 z-[5] flex flex-col gap-3 bg-card px-6 pb-3 @min-[22rem]:sticky">
            <p className="text-sm wrap-anywhere text-muted-foreground" aria-live="polite">
              {t('txList.scope.current', { name: draft?.name ?? t('txList.scope.all') })}
            </p>
            <MerchantSearchField value={keyword} onChange={setKeyword} />
            {showTabs && (
              // 탭은 줄바꿈하지 않고 탭 줄 안에서만 가로로 넘어간다(페이지 가로 스크롤 없음).
              <PillTabsList aria-label={t('txList.scope.tabs')}>
                {levels.map((item, index) => (
                  <PillTabsTrigger
                    key={item}
                    value={item}
                    ref={(node) => {
                      tabRefs.current[index] = node
                    }}
                  >
                    {t(LEVEL_LABEL[item])}
                  </PillTabsTrigger>
                ))}
              </PillTabsList>
            )}
          </div>

          {showTabs ? (
            // 단계 탭의 패널. 안에 고를 행이 있으므로 패널 자체는 Tab 순서에 넣지 않는다(바꾸기 전과 같은 Tab 순서).
            <TabsContent value={level} tabIndex={-1} className={LIST_AREA_CLASS}>
              {list}
            </TabsContent>
          ) : (
            <div className={LIST_AREA_CLASS}>{list}</div>
          )}
        </Tabs>
      </div>

      <SheetFooter className={SHEET_FOOTER_CLASS}>
        {/* 버튼 글자는 늘 같다(큰 글씨에서도 한 줄). */}
        <Button size="lg" className="w-full" onClick={() => onDone(draft)}>
          {t('txList.scope.done')}
        </Button>
      </SheetFooter>
    </>
  )
}

type LevelListProps = {
  level: ScopeLevel
  parent: ScopeSelection | undefined
  draft: ScopeSelection | null
  allName: string
  allSelected: boolean
  onChooseAll: () => void
  onChoose: (node: ScopeNode) => void
}

/** 한 단계 목록: "전체" + 항목 50개까지 + (넘으면) 검색 안내. 가맹점은 위 검색칸으로 모두 찾을 수 있다. */
function LevelList({ level, parent, draft, allName, allSelected, onChooseAll, onChoose }: LevelListProps) {
  const t = useT()
  const locale = useLocale()
  const query = useScopeNodesData({
    level,
    parent: parent ? { level: parent.level, id: parent.id } : undefined,
    size: SCOPE_NODE_MAX_SIZE,
  })

  if (!query.data) {
    if (query.error) {
      // 실패해도 배치를 바꾸지 않는다: 같은 목록 틀에 "전체"(데이터 없이도 고를 수 있음) + 값 자리 "-",
      // 위 "불러오지 못했어요 ↻" 줄로 다시 불러온다(배너·[다시 시도] 버튼 없음).
      return (
        <div className="flex flex-col gap-3">
          <RefreshStatus
            updatedAt={query.dataUpdatedAt}
            refreshing={query.isFetching}
            failed
            onRefresh={() => void query.refetch()}
          />
          <Card padding="list" role="group" aria-label={t('txList.scope.listLabel', { level: t(LEVEL_LABEL[level]) })}>
            <RowList inset="none">
              <li>
                <ScopeOption name={allName} selected={allSelected} onPress={onChooseAll} />
              </li>
              <li className="px-6 py-4 text-base text-muted-foreground">
                <ValueUnavailable />
              </li>
            </RowList>
          </Card>
        </div>
      )
    }
    return <ListSkeleton rows={4} icon={false} />
  }

  const { items, totalCount } = query.data
  const truncated = totalCount > items.length
  const count = (value: number) => formatNumber(value, locale)

  return (
    <div
      className={cn('flex flex-col gap-3', query.isPlaceholderData && 'opacity-60')}
      aria-busy={query.isPlaceholderData}
    >
      <Card padding="list" role="group" aria-label={t('txList.scope.listLabel', { level: t(LEVEL_LABEL[level]) })}>
        <RowList inset="none">
          <li>
            <ScopeOption name={allName} selected={allSelected} onPress={onChooseAll} />
          </li>
          {items.map((node) => (
            <li key={node.id}>
              <ScopeOption
                name={node.name}
                // 가맹점은 MID(가짜 값), 상위 단계는 아래 가맹점 수.
                sub={node.level === 'mid' ? node.id : t('txList.scope.merchantCount', { count: node.merchantCount })}
                selected={draft?.level === node.level && draft.id === node.id}
                drill={node.level !== 'mid'}
                onPress={() => onChoose(node)}
              />
            </li>
          ))}
        </RowList>
        {items.length === 0 && <p className="px-6 py-4 text-sm text-muted-foreground">{t('txList.scope.empty')}</p>}
      </Card>
      {truncated && (
        <p className="px-2 text-sm text-muted-foreground">
          {t(level === 'mid' ? 'txList.scope.tooManyMerchants' : 'txList.scope.tooManyNodes', {
            shown: count(items.length),
            total: count(totalCount),
          })}
        </p>
      )}
    </div>
  )
}

type ScopeOptionProps = {
  icon?: BadgeIcon
  name: string
  sub?: string
  selected: boolean
  drill?: boolean
  onPress: () => void
}

/** 목록 한 줄. 선택은 체크 아이콘 + 굵은 글자 + 이름(색만으로 알리지 않음). 상호는 말줄임하지 않는다. */
function ScopeOption({ icon, name, sub, selected, drill = false, onPress }: ScopeOptionProps) {
  const t = useT()
  return (
    <ListRow
      icon={icon}
      title={<span className={cn('wrap-anywhere', selected && 'font-bold')}>{name}</span>}
      description={sub}
      onClick={onPress}
      aria-label={[name, sub, selected ? t('txList.scope.selected') : undefined].filter(Boolean).join(', ')}
      chevron={drill}
      trailing={selected ? <Checkmark24Filled className="size-5 shrink-0 text-foreground" aria-hidden /> : undefined}
    />
  )
}
