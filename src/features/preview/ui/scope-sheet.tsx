import { useState } from 'react'
import { Check, ChevronRight } from 'lucide-react'

import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/shared/ui/sheet'
import { TextField } from '@/shared/ui/text-field'

import { usePreviewActions, useScopePath } from '../model/preview-store'
import { LEVEL_LABELS, type Scenario } from '../scenarios'
import { allMerchants, resolveScope, stepItems, type ScopePath } from '../scope'

/** 한 번에 그리는 목록 수. 그 이상은 검색으로 찾는다(Shopify도 많으면 검색으로 넘긴다). */
const LIST_LIMIT = 30

type ScopeSheetProps = { scenario: Scenario; open: boolean; onOpenChange: (open: boolean) => void }

/**
 * 범위 선택 시트 하나로 모든 다중 가맹점 계정을 처리한다. 계정 종류를 보지 않고 `levels` 배열을 그대로 단계 탭으로 그린다.
 * 검색(가맹점명·MID)이 맨 위, 그 아래 단계 탭, 목록 맨 위 "전체". 상위를 고르면 다음 단계로 넘어가며 하위가 좁혀진다.
 */
export function ScopeSheet({ scenario, open, onOpenChange }: ScopeSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="h-[calc(100dvh-4.5rem)]">
        {/* 시트가 열릴 때마다 지금 범위에서 새로 시작한다(닫으면 안쪽 상태가 사라짐). */}
        <ScopeSheetBody scenario={scenario} onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  )
}

function ScopeSheetBody({ scenario, onDone }: { scenario: Scenario; onDone: () => void }) {
  const applied = useScopePath(scenario.id)
  const { setPath } = usePreviewActions()
  const [draft, setDraft] = useState<ScopePath>(applied)
  const [tab, setTab] = useState(Math.min(applied.nodes.length, scenario.levels.length - 1))
  const [keyword, setKeyword] = useState('')

  const scope = resolveScope(scenario, draft)
  const level = scenario.levels[tab] ?? 'mid'
  const isLeaf = tab === scenario.levels.length - 1
  const query = keyword.trim().toLowerCase()
  const searching = query !== ''
  const items = searching
    ? allMerchants(scenario)
        .filter((merchant) => merchant.name.includes(query) || merchant.mid.toLowerCase().includes(query))
        .map((merchant) => ({ id: merchant.mid, name: merchant.name, sub: merchant.mid, count: 1 }))
    : stepItems(scenario, draft, tab)
  const selectedId = isLeaf || searching ? draft.mid : (draft.nodes[tab] ?? null)
  const crumbs = draft.nodes.map((_, depth) =>
    resolveScope(scenario, { nodes: draft.nodes.slice(0, depth + 1), mid: null }),
  )

  const apply = (path: ScopePath) => {
    setPath(scenario.id, path)
    onDone()
  }
  // 가맹점(맨 아래 단계·검색 결과)을 고르면 바로 적용하고, 상위 단계를 고르면 다음 단계로 넘어간다.
  const choose = (id: string) => {
    if (searching) return apply({ nodes: [], mid: id })
    if (isLeaf) return apply({ nodes: draft.nodes, mid: id })
    setDraft({ nodes: [...draft.nodes.slice(0, tab), id], mid: null })
    setTab(tab + 1)
  }
  const chooseAll = () => setDraft({ nodes: draft.nodes.slice(0, tab), mid: null })

  return (
    <>
      <SheetHeader>
        <SheetTitle>조회 범위</SheetTitle>
        <SheetDescription className="text-sm tabular-nums">
          {[...crumbs.map((crumb) => crumb.selected?.name), `${scope.merchants.length}곳`].filter(Boolean).join(' › ')}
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
            <div role="tablist" aria-label="찾는 단계" className="flex flex-wrap gap-1 rounded-full bg-secondary p-1">
              {scenario.levels.map((item, index) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={index === tab}
                  onClick={() => setTab(index)}
                  className={cn(
                    'min-h-11 flex-1 rounded-full px-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    index === tab ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground',
                  )}
                >
                  {LEVEL_LABELS[item]}
                </button>
              ))}
            </div>
            <p className="flex items-center gap-1 px-1 text-xs text-muted-foreground">
              <Badge>참고안</Badge> 단계 이름은 기존 앱 이름표를 따랐어요
            </p>
          </div>
        )}
      </div>

      <ul
        className="mt-2 flex-1 overflow-y-auto px-2"
        aria-label={searching ? '검색 결과' : `${LEVEL_LABELS[level]} 목록`}
      >
        {!searching && (
          <ScopeOption
            name={`전체 ${LEVEL_LABELS[level]}`}
            sub={`${stepItems(scenario, draft, tab).reduce((sum, item) => sum + item.count, 0)}곳`}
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

      <SheetFooter className="pt-3">
        <Button size="lg" className="w-full" onClick={() => apply(draft)}>
          이 범위로 보기 · {scope.merchants.length}곳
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
