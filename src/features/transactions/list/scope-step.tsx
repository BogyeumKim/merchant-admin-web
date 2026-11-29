import { useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { Check, ChevronLeft } from 'lucide-react'

import {
  SCOPE_NODE_MAX_SIZE,
  useScopeNodesData,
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
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/shared/ui/sheet'
import { ListSkeleton } from '@/shared/ui/skeleton'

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
  /** 고르지 않고 조건 화면으로 돌아간다(이 단계의 선택은 버린다). */
  onBack: () => void
  /** 고른 범위를 초안에 넣고 조건 화면으로 돌아간다. */
  onDone: (scope: ScopeSelection | null) => void
}

/**
 * 필터 시트 안의 가맹점 단계(시트를 겹쳐 열지 않는다). 구성: [지금 고른 범위] → (검색 칸 자리) → [단계 탭] → ["전체" + 목록] + [고정 하단 버튼].
 * - 단계 탭은 잠그지 않는다: 위 단계를 고르지 않았으면 그 단계 항목을 계정 전체에서 보여 준다.
 * - 상위 단계 항목을 고르면 다음 단계 탭으로 넘어가고, 가맹점을 고르면 바로 조건 화면으로 돌아간다.
 * - 한 단계 목록은 50개까지만 그린다(1,284곳 칩을 모두 그리지 않음). 넘으면 "검색으로 찾아 주세요"를 안내한다.
 */
export function ScopeStep({ levels, value, titleRef, onBack, onDone }: ScopeStepProps) {
  const t = useT()
  const [draft, setDraft] = useState<ScopeSelection | null>(value)
  const [tab, setTab] = useState(() => Math.max(0, value ? levels.indexOf(value.level) : 0))
  // 이 단계에서 위에서부터 고른 상위 단계 항목들. 탭 i의 부모는 i보다 위 단계에서 마지막으로 고른 항목이다.
  const [trail, setTrail] = useState<ScopeSelection[]>([])
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const level = levels[tab] ?? 'mid'
  const parent = trail.filter((item) => levels.indexOf(item.level) < tab).at(-1)

  const moveTab = (next: number, focus = false) => {
    setTab(next)
    const el = tabRefs.current[next]
    // 탭 줄은 가로로만 넘어간다. 고른 탭이 보이도록 탭 줄 안에서만 스크롤한다.
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (focus) el?.focus()
  }
  const onTabKey = (event: KeyboardEvent) => {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (delta === 0) return
    event.preventDefault()
    moveTab((tab + delta + levels.length) % levels.length, true)
  }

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

  return (
    <>
      <SheetHeader className={SHEET_HEADER_CLASS}>
        <Button
          variant="ghost"
          size="icon"
          className="-ml-3 shrink-0"
          aria-label={t('txList.scope.back')}
          onClick={onBack}
        >
          <ChevronLeft className="size-6" aria-hidden />
        </Button>
        <SheetTitle ref={titleRef} tabIndex={-1} className={SHEET_TITLE_CLASS}>
          {t('txList.section.merchant')}
        </SheetTitle>
        <SheetCloseButton />
        <SheetDescription className="sr-only">{t('txList.scope.description')}</SheetDescription>
      </SheetHeader>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {/* 지금 고른 범위·검색 칸·단계 탭은 목록을 내려도 시트 위에 붙어 있다. */}
        <div className="sticky top-0 z-[5] flex flex-col gap-3 bg-card px-6 pb-3">
          <p className="text-sm break-words text-muted-foreground" aria-live="polite">
            {t('txList.scope.current', { name: draft?.name ?? t('txList.scope.all') })}
          </p>
          {/*
            TODO(impl-payreq 공용 MerchantSearch): 여기에 공용 가맹점 검색 칸을 끼운다.
            검색어가 있으면 아래 단계 탭·목록 대신 검색 결과(디바운스 300ms, signal 취소, keepPreviousData, 50개씩 무한 스크롤)를 그리고,
            결과에서 가맹점을 고르면 `onDone({ level: 'mid', id, name })`을 부른다.
          */}
          {levels.length > 1 && (
            // 탭은 줄바꿈하지 않고 탭 줄 안에서만 가로로 넘어간다(페이지 가로 스크롤 없음). 방향키로 옮긴다.
            <div
              role="tablist"
              aria-label={t('txList.scope.tabs')}
              className="flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-full bg-secondary p-1"
            >
              {levels.map((item, index) => (
                <button
                  key={item}
                  ref={(node) => {
                    tabRefs.current[index] = node
                  }}
                  type="button"
                  role="tab"
                  aria-selected={index === tab}
                  tabIndex={index === tab ? 0 : -1}
                  onClick={() => moveTab(index)}
                  onKeyDown={onTabKey}
                  className={cn(
                    'min-h-11 flex-1 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors outline-none',
                    // 선택 탭은 칩과 같은 중립 강조(ink 채움): 라이트·다크 모두 바탕(secondary)과 3:1 이상.
                    index === tab ? 'bg-ink text-card' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {t(LEVEL_LABEL[item])}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 pt-1 pb-4">
          <LevelList
            level={level}
            parent={parent}
            draft={draft}
            allName={allName}
            allSelected={allSelected}
            onChooseAll={chooseAll}
            onChoose={choose}
          />
        </div>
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

/** 한 단계 목록: "전체" + 항목 50개까지 + (넘으면) 검색 안내. */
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
      return (
        <Card padding="none">
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </Card>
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
                sub={
                  node.level === 'mid' ? node.id : t('txList.scope.merchantCount', { count: count(node.merchantCount) })
                }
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

type ScopeOptionProps = { name: string; sub?: string; selected: boolean; drill?: boolean; onPress: () => void }

/** 목록 한 줄. 선택은 체크 아이콘 + 굵은 글자 + 이름(색만으로 알리지 않음). 상호는 말줄임하지 않는다. */
function ScopeOption({ name, sub, selected, drill = false, onPress }: ScopeOptionProps) {
  const t = useT()
  return (
    <ListRow
      title={<span className={cn('break-words', selected && 'font-bold')}>{name}</span>}
      description={sub}
      onClick={onPress}
      aria-label={[name, sub, selected ? t('txList.scope.selected') : undefined].filter(Boolean).join(', ')}
      chevron={drill}
      trailing={
        selected ? <Check className="size-5 shrink-0 text-foreground" strokeWidth={2.5} aria-hidden /> : undefined
      }
    />
  )
}
