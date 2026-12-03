import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router'

import { useT } from '@/shared/i18n'
import { historyIndex } from '@/shared/lib/history'
import { cn } from '@/shared/lib/utils'

import { useInSplitPane, usePaneBackSteps } from './list-detail'

/**
 * 화면 틀(canvas 바탕). 폴더블·태블릿에서도 한 컬럼을 가운데 둔다(42rem 상한). 높이는 고정하지 않는다(큰 글씨 대응).
 * 대시보드형 카드 격자(`CardGrid`)가 있는 화면은 카드 수와 상관없이 상한을 64rem으로 넓혀 펼친 화면에서 2칸이 되게 한다
 * (한 칸 최대 30rem 안팎). 카드 수로 폭을 나누면 탭마다 틀 폭이 달라져 탭을 옮길 때 큰 제목의 왼쪽 끝이 튄다
 * (펼친 Duo에서 x 20 ↔ 117). 카드가 하나면 격자 첫 칸(제목과 같은 왼쪽 끝)에 반 폭으로 놓인다.
 * 이것도 화면이 prop으로 고르지 않고 `:has()`로 본다: 목록·상세·입력 화면은 격자가 없으니 그대로 한 컬럼이다.
 * 구성: `<Page><PageHeader /><PageContent>…</PageContent><BottomActionBar>…</BottomActionBar></Page>`
 *
 * 아래 safe-area(홈 인디케이터) 여백은 화면 맨 아래 요소 한 곳만 더한다(body는 더하지 않는다, index.css).
 * 하단 버튼 바가 있으면 바가 더하므로(키보드가 열리면 바가 뺀다) 여기서는 0, 없으면 여기서 더해 마지막 내용이
 * 홈 인디케이터에 가리지 않게 한다. 바 유무를 prop으로 받지 않고 CSS `:has()`로 본다: 화면마다 맞춰 줄 값이 없고
 * Tailwind v4가 이미 요구하는 브라우저 범위(iOS 16.4+)에서 지원된다.
 *
 * 넓은 창 목록·상세(`ListDetailLayout`)의 칸 안이면 `<main>` 대신 `div`다: 랜드마크 `main`은 두 칸 전체 하나.
 * 폭 상한·가운데 정렬은 칸 안에서도 같다(칸이 상한보다 좁으면 칸을 채운다).
 */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  const Root = useInSplitPane() ? 'div' : 'main'
  return (
    <Root
      className={cn(
        'mx-auto flex min-h-dvh w-full max-w-2xl flex-col pb-[env(safe-area-inset-bottom)] has-[[data-slot=card-grid]]:max-w-5xl has-[>[data-slot=bottom-action-bar]]:pb-0',
        className,
      )}
    >
      {children}
    </Root>
  )
}

/** 본문: 좌우 여백(gutter 16), 묶음 사이 24. 남는 높이를 채워 하단 버튼을 아래로 민다. */
export function PageContent({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-1 flex-col gap-6 px-gutter pt-2 pb-8', className)}>{children}</div>
}

type PageHeaderProps = {
  title: string
  /** 상세 화면이면 뒤로 갈 곳(히스토리가 없을 때). 탭 루트면 생략한다: 큰 제목(28)으로 그린다. */
  backTo?: string
  /** 상세 헤더 오른쪽 동작(아이콘 버튼 등, 44px 이상). */
  trailing?: ReactNode
}

/**
 * 탭 루트: 왼쪽 정렬 큰 제목(28, 스크롤과 함께 올라간다).
 * 상세: 위에 붙는 헤더. [뒤로] 가운데 제목(17) [trailing]. 네이티브 내비게이션 바처럼 바탕은 canvas와 같고
 * 제목은 양쪽 칸 너비를 같게 잡아 정확히 가운데 둔다. 긴 제목은 줄바꿈한다(큰 글씨에서 잘리지 않게).
 * 뒤로 몇 칸 가는지는 칸이 정한다(`usePaneBackSteps`): 보통 1, 넓은 창 목록 칸은 상세를 연 만큼 더, 상세 칸은 항목 첫 화면이면 버튼 없음(칸 안에서 더 들어간 화면은 1).
 */
export function PageHeader({ title, backTo, trailing }: PageHeaderProps) {
  const t = useT()
  const navigate = useNavigate()
  const backSteps = usePaneBackSteps()

  if (backTo === undefined) {
    return (
      <header className="px-gutter pt-6 pb-4">
        <h1 className="px-1 text-3xl font-bold tracking-tight">{title}</h1>
      </header>
    )
  }

  const goBack = () => {
    if (backSteps === null) return
    if (historyIndex() >= backSteps) void navigate(-backSteps)
    else void navigate(backTo, { replace: true })
  }

  return (
    <header className="sticky top-0 z-10 grid min-h-14 grid-cols-[minmax(2.75rem,1fr)_minmax(0,auto)_minmax(2.75rem,1fr)] items-center gap-2 bg-background px-2 py-1">
      {backSteps === null ? (
        <span aria-hidden />
      ) : (
        <button
          type="button"
          onClick={goBack}
          aria-label={t('common.back')}
          className="inline-flex size-11 items-center justify-center justify-self-start rounded-full outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted"
        >
          <ChevronLeft className="size-6" aria-hidden />
        </button>
      )}
      <h1 className="text-center text-lg font-semibold">{title}</h1>
      <div className="flex justify-self-end">{trailing}</div>
    </header>
  )
}
