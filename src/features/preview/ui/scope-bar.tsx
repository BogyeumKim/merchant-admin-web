import { useState } from 'react'
import { ChevronDown, Store } from 'lucide-react'

import type { Scenario } from '../scenarios'
import type { ScopeData } from '../scope'

import { ScopeSheet } from './scope-sheet'

/**
 * 모든 계정의 모든 화면 맨 위에 두는 범위 표시줄 하나.
 * 고를 수 있으면(가맹점이 여러 곳) 시트를 여는 버튼, 아니면 같은 자리의 정적 이름표다. 차이는 `scope.selectable` 하나.
 */
export function ScopeBar({ scenario, scope }: { scenario: Scenario; scope: ScopeData }) {
  const [open, setOpen] = useState(false)
  const name = scope.selected?.name ?? (scope.merchants.length === 1 ? scope.merchants[0]?.name : '전체 가맹점')
  const count = scope.merchants.length > 1 ? ` · ${scope.merchants.length}곳` : ''
  const label = (
    <>
      <Store className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 tabular-nums">
        {name}
        {count}
      </span>
    </>
  )

  return scope.selectable ? (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`조회 범위: ${name}${count}, 바꾸기`}
        className="inline-flex min-h-11 w-fit max-w-full items-center gap-2 self-start rounded-full border border-border bg-card py-2 pr-3 pl-4 text-left text-sm font-semibold outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted"
      >
        {label}
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>
      <ScopeSheet scenario={scenario} open={open} onOpenChange={setOpen} />
    </>
  ) : (
    <p className="inline-flex min-h-11 items-center gap-2 self-start px-1 text-sm font-semibold">{label}</p>
  )
}
