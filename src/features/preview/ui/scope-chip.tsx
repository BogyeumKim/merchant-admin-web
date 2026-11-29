import { ChevronRight, Store } from 'lucide-react'
import { Link } from 'react-router'

import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'

import { previewPath, type Scenario } from '../scenarios'

/** 여러 가맹점 계정의 범위 칩. 누르면 범위 선택 시안. */
export function ScopeChip({ scenario }: { scenario: Scenario }) {
  return (
    <Link
      to={previewPath('scope', scenario.id)}
      onClick={(event) => !tryAcquireNavigation() && event.preventDefault()}
      aria-label={`조회 범위: 전체 가맹점 ${scenario.merchantCount}곳, 바꾸기`}
      className="inline-flex min-h-11 w-fit items-center gap-2 self-start rounded-full border border-border bg-card py-2 pr-3 pl-4 text-sm font-semibold outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted"
    >
      <Store className="size-4 text-muted-foreground" aria-hidden />
      <span className="tabular-nums">전체 가맹점 · {scenario.merchantCount}곳</span>
      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
    </Link>
  )
}
