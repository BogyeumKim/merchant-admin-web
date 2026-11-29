import { useRef, useState, type KeyboardEvent } from 'react'
import { Check } from 'lucide-react'

import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'

import { LEVEL_LABELS, type Scenario } from '../scenarios'
import { resolveScope, stepItems, type ScopePath } from '../scope'

import { MerchantResults, MerchantSearchField } from './merchant-search'
import { SheetFooter } from './sheet'

type ScopePickerProps = {
  scenario: Scenario
  /** 지금 고른 범위(필터 시트 초안). */
  value: ScopePath
  /** 고르기를 마쳤을 때(필터 시트의 초안에 넣고 조건 화면으로 돌아간다). */
  onDone: (path: ScopePath) => void
}

/**
 * 가맹점 고르기 단계(필터 시트 안). 계정 종류를 보지 않고 `levels` 배열을 그대로 단계 탭으로 그린다.
 * 구성: [스크롤 영역: 경로 → 검색 → 단계 탭 → "전체" + 목록] + [고정 하단 버튼]. 시트를 겹쳐 열지 않는다.
 */
export function ScopePicker({ scenario, value, onDone }: ScopePickerProps) {
  const [draft, setDraft] = useState<ScopePath>(value)
  const [tab, setTab] = useState(Math.min(value.nodes.length, scenario.levels.length - 1))
  const [keyword, setKeyword] = useState('')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const scope = resolveScope(scenario, draft)
  const level = scenario.levels[tab] ?? 'mid'
  const isLeaf = tab === scenario.levels.length - 1
  const searching = keyword.trim() !== ''
  // 위 단계(총판·대리점·딜러)는 몇 개뿐이라 경로 데이터로 그리고, 가맹점(맨 아래 단계·검색)은 서버 검색 + 무한 스크롤.
  const stepList = isLeaf || searching ? [] : stepItems(scenario, draft, tab)
  const nodeSelected = draft.nodes.length > tab ? draft.nodes.slice(0, tab + 1).join('-') : null
  const crumbs = draft.nodes.map(
    (_, depth) => resolveScope(scenario, { nodes: draft.nodes.slice(0, depth + 1), mid: null }).selected?.name,
  )

  const apply = (path: ScopePath) => onDone(path)
  // 가맹점(맨 아래 단계·검색 결과)을 고르면 바로 적용하고, 상위 단계를 고르면 다음 단계로 넘어간다.
  const chooseMerchant = (mid: string) => apply(searching ? { nodes: [], mid } : { nodes: draft.nodes, mid })
  const chooseNode = (id: string) => {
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
        {/* 검색칸·단계 탭은 목록을 내려도 시트 위에 붙어 있다. */}
        <div className="sticky top-0 z-[5] flex flex-col gap-3 bg-card px-6 pb-3">
          <p className="text-sm text-muted-foreground tabular-nums">
            {[...crumbs, `${scope.merchants.length.toLocaleString('ko-KR')}곳`].filter(Boolean).join(' › ')}
          </p>
          <MerchantSearchField value={keyword} onChange={setKeyword} />
          {scenario.levels.length > 1 && !searching && (
            <div className="flex flex-col gap-1.5">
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
                      'min-h-11 flex-1 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors outline-none',
                      // 선택 탭은 칩과 같은 중립 강조(ink 채움): 라이트·다크 모두 바탕(secondary)과 3:1 이상.
                      index === tab ? 'bg-ink text-card' : 'text-muted-foreground hover:text-foreground',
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

        <div className="px-4 pt-1 pb-4">
          {isLeaf || searching ? (
            <MerchantResults
              filters={{ scenarioId: scenario.id, nodes: searching ? [] : draft.nodes }}
              keyword={keyword}
              action={{ kind: 'select', selectedMid: draft.mid, onSelect: (merchant) => chooseMerchant(merchant.mid) }}
              leadingRow={
                <li>
                  <ScopeOption name="전체 가맹점" selected={draft.mid === null} onPress={chooseAll} />
                </li>
              }
            />
          ) : (
            <Card padding="list" role="group" aria-label={`${LEVEL_LABELS[level]} 목록`}>
              <RowList inset="none">
                <li>
                  <ScopeOption
                    name={`전체 ${LEVEL_LABELS[level]}`}
                    sub={`${stepList.reduce((sum, item) => sum + item.count, 0).toLocaleString('ko-KR')}곳`}
                    selected={nodeSelected === null}
                    onPress={chooseAll}
                  />
                </li>
                {stepList.map((item) => (
                  <li key={item.id}>
                    <ScopeOption
                      name={item.name}
                      sub={`${item.count.toLocaleString('ko-KR')}곳`}
                      selected={item.id === nodeSelected}
                      drill
                      onPress={() => chooseNode(item.id)}
                    />
                  </li>
                ))}
              </RowList>
            </Card>
          )}
        </div>
      </div>

      <SheetFooter className="border-t px-6">
        {/* 버튼 글자는 늘 같다. 수는 위 경로 줄에 있으므로 버튼에 넣지 않는다(큰 글씨에서도 한 줄). */}
        <Button size="lg" className="w-full" onClick={() => apply(draft)}>
          이 범위로 고르기
        </Button>
      </SheetFooter>
    </>
  )
}

type ScopeOptionProps = { name: string; sub?: string; selected: boolean; drill?: boolean; onPress: () => void }

/** 목록 한 줄. 선택은 체크 아이콘 + 굵은 글자 + 이름(색만으로 알리지 않음). */
function ScopeOption({ name, sub, selected, drill = false, onPress }: ScopeOptionProps) {
  return (
    <ListRow
      title={<span className={selected ? 'font-bold' : undefined}>{name}</span>}
      description={sub}
      onClick={onPress}
      aria-label={[name, sub, selected ? '선택됨' : undefined].filter(Boolean).join(', ')}
      chevron={drill}
      trailing={
        selected ? <Check className="size-5 shrink-0 text-foreground" strokeWidth={2.5} aria-hidden /> : undefined
      }
    />
  )
}
