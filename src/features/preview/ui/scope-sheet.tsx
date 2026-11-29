import { useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronRight } from 'lucide-react'

import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/shared/ui/sheet'
import { TextField } from '@/shared/ui/text-field'

import { usePreviewActions, useScopePath } from '../model/preview-store'
import { LEVEL_LABELS, type Scenario } from '../scenarios'
import { allMerchants, resolveScope, stepItems, type ScopePath } from '../scope'

import { NEUTRAL_RING } from './neutral-ring'

/** 한 번에 그리는 목록 수. 그 이상은 검색으로 찾는다(Shopify도 많으면 검색으로 넘긴다). */
const LIST_LIMIT = 30

type ScopeSheetProps = { scenario: Scenario; open: boolean; onOpenChange: (open: boolean) => void }

/**
 * 범위 선택 시트 하나로 모든 다중 가맹점 계정을 처리한다. 계정 종류를 보지 않고 `levels` 배열을 그대로 단계 탭으로 그린다.
 * 구성: [스크롤 영역: 제목·경로 → 검색 → 단계 탭 → "전체" + 목록] + [고정 하단 버튼].
 * 큰 글씨에서도 목록이 0 높이가 되지 않게 머리까지 함께 스크롤하고, 버튼만 고정한다. 시트 높이는 내용에 맞추고 최대 높이를 둔다.
 */
export function ScopeSheet({ scenario, open, onOpenChange }: ScopeSheetProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="overflow-hidden"
        style={NEUTRAL_RING}
        // 검색칸이 자동 포커스되면 키보드가 올라와 목록과 버튼을 가린다(Fold). 제목에 포커스를 두고, 키보드는 검색칸을 눌렀을 때만.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          titleRef.current?.focus()
        }}
      >
        {/* 시트가 열릴 때마다 지금 범위에서 새로 시작한다(닫으면 안쪽 상태가 사라짐). */}
        <ScopeSheetBody scenario={scenario} titleRef={titleRef} onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  )
}

type BodyProps = { scenario: Scenario; titleRef: React.RefObject<HTMLHeadingElement | null>; onDone: () => void }

function ScopeSheetBody({ scenario, titleRef, onDone }: BodyProps) {
  const applied = useScopePath(scenario.id)
  const { setPath } = usePreviewActions()
  const [draft, setDraft] = useState<ScopePath>(applied)
  const [tab, setTab] = useState(Math.min(applied.nodes.length, scenario.levels.length - 1))
  const [keyword, setKeyword] = useState('')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const scope = resolveScope(scenario, draft)
  const level = scenario.levels[tab] ?? 'mid'
  const isLeaf = tab === scenario.levels.length - 1
  const query = keyword.trim().toLowerCase()
  const searching = query !== ''
  const stepList = stepItems(scenario, draft, tab)
  const items = searching
    ? allMerchants(scenario)
        .filter((merchant) => merchant.name.includes(query) || merchant.mid.toLowerCase().includes(query))
        .map((merchant) => ({ id: merchant.mid, name: merchant.name, sub: merchant.mid, count: 1 }))
    : stepList
  const nodeSelected = draft.nodes.length > tab ? draft.nodes.slice(0, tab + 1).join('-') : null
  const selectedId = isLeaf || searching ? draft.mid : nodeSelected
  const crumbs = draft.nodes.map(
    (_, depth) => resolveScope(scenario, { nodes: draft.nodes.slice(0, depth + 1), mid: null }).selected?.name,
  )

  const apply = (path: ScopePath) => {
    setPath(scenario.id, path)
    onDone()
  }
  // 가맹점(맨 아래 단계·검색 결과)을 고르면 바로 적용하고, 상위 단계를 고르면 다음 단계로 넘어간다.
  const choose = (id: string) => {
    if (searching) return apply({ nodes: [], mid: id })
    if (isLeaf) return apply({ nodes: draft.nodes, mid: id })
    setDraft({ nodes: id.split('-'), mid: null })
    moveTab(tab + 1)
  }
  const chooseAll = () => setDraft({ nodes: draft.nodes.slice(0, tab), mid: null })

  const moveTab = (next: number, focus = false) => {
    setTab(next)
    const el = tabRefs.current[next]
    // 탭 줄은 가로로만 넘어간다. 고른 탭이 보이도록 탭 줄 안에서만 스크롤한다.
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    if (focus) el?.focus()
  }
  const onTabKey = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    moveTab((tab + step + scenario.levels.length) % scenario.levels.length, true)
  }

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <SheetHeader>
          <SheetTitle ref={titleRef} tabIndex={-1} className="outline-none">
            조회 범위
          </SheetTitle>
          <SheetDescription className="text-sm tabular-nums">
            {[...crumbs, `${scope.merchants.length}곳`].filter(Boolean).join(' › ')}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-3 px-6 pt-2">
          <TextField
            label="가맹점 검색"
            type="search"
            placeholder="가맹점명 또는 MID"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
          {scenario.levels.length > 1 && !searching && (
            <div className="flex flex-col gap-1">
              {/* 탭은 줄바꿈하지 않고 탭 줄 안에서만 가로로 넘어간다(페이지 가로 스크롤 없음). 방향키로 옮긴다. */}
              <div
                role="tablist"
                aria-label="찾는 단계"
                className="flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-full bg-secondary p-1"
              >
                {scenario.levels.map((item, index) => (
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
                      'min-h-11 flex-1 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      // 선택 탭은 칩과 같은 중립 강조(ink 채움): 라이트·다크 모두 바탕(secondary)과 3:1 이상.
                      index === tab ? 'bg-ink text-card' : 'text-muted-foreground',
                    )}
                  >
                    {LEVEL_LABELS[item]}
                  </button>
                ))}
              </div>
              <p className="flex flex-wrap items-center gap-1 px-1 text-xs text-muted-foreground">
                <Badge>참고안</Badge> 단계 이름은 기존 앱 이름표를 따랐어요
              </p>
            </div>
          )}
        </div>

        <ul className="mt-2 px-2 pb-2" aria-label={searching ? '검색 결과' : `${LEVEL_LABELS[level]} 목록`}>
          {!searching && (
            <ScopeOption
              name={`전체 ${LEVEL_LABELS[level]}`}
              sub={`${stepList.reduce((sum, item) => sum + item.count, 0)}곳`}
              selected={selectedId === null}
              onPress={chooseAll}
            />
          )}
          {items.slice(0, LIST_LIMIT).map((item) => (
            <ScopeOption
              key={item.id}
              name={item.name}
              sub={item.sub}
              selected={item.id === selectedId}
              drill={!isLeaf && !searching}
              onPress={() => choose(item.id)}
            />
          ))}
          {items.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-muted-foreground">찾는 가맹점이 없어요</li>
          )}
          {items.length > LIST_LIMIT && (
            <li className="px-4 py-3 text-sm text-muted-foreground">
              {items.length - LIST_LIMIT}곳 더 있어요. 검색으로 찾아 주세요.
            </li>
          )}
        </ul>
      </div>

      <SheetFooter className="shrink-0 border-t border-border pt-3">
        {/* 버튼 글자는 늘 같다. 수는 위 경로 줄에 있으므로 버튼에 넣지 않는다(큰 글씨에서도 한 줄). */}
        <Button size="lg" className="w-full" onClick={() => apply(draft)}>
          이 범위로 보기
        </Button>
      </SheetFooter>
    </>
  )
}

type ScopeOptionProps = { name: string; sub: string; selected: boolean; drill?: boolean; onPress: () => void }

/** 목록 한 줄. 선택은 체크 아이콘 + 굵은 글자 + aria-pressed(색만으로 알리지 않음). */
function ScopeOption({ name, sub, selected, drill = false, onPress }: ScopeOptionProps) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onPress}
        className="flex min-h-14 w-full items-center gap-3 rounded-lg px-4 py-2 text-left outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cn('text-base', selected ? 'font-bold' : 'font-medium')}>{name}</span>
          <span className="text-sm text-muted-foreground tabular-nums">{sub}</span>
        </span>
        {selected && <Check className="size-5 shrink-0 text-foreground" aria-hidden />}
        {drill && <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
      </button>
    </li>
  )
}
