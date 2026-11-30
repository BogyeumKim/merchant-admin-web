import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router'

import { useT } from '@/shared/i18n'
import { canGoBackInHistory } from '@/shared/lib/history'
import { cn } from '@/shared/lib/utils'

/**
 * 한 컬럼 화면 틀(canvas 바탕). 폴더블·태블릿에서도 같은 한 컬럼을 가운데 둔다. 높이는 고정하지 않는다(큰 글씨 대응).
 * 구성: `<Page><PageHeader /><PageContent>…</PageContent><BottomActionBar>…</BottomActionBar></Page>`
 *
 * 아래 safe-area(홈 인디케이터) 여백은 화면 맨 아래 요소 한 곳만 더한다(body는 더하지 않는다, index.css).
 * 하단 버튼 바가 있으면 바가 더하므로(키보드가 열리면 바가 뺀다) 여기서는 0, 없으면 여기서 더해 마지막 내용이
 * 홈 인디케이터에 가리지 않게 한다. 바 유무를 prop으로 받지 않고 CSS `:has()`로 본다: 화면마다 맞춰 줄 값이 없고
 * Tailwind v4가 이미 요구하는 브라우저 범위(iOS 16.4+)에서 지원된다.
 */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main
      className={cn(
        'mx-auto flex min-h-dvh w-full max-w-2xl flex-col pb-[env(safe-area-inset-bottom)] has-[>[data-slot=bottom-action-bar]]:pb-0',
        className,
      )}
    >
      {children}
    </main>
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
 */
export function PageHeader({ title, backTo, trailing }: PageHeaderProps) {
  const t = useT()
  const navigate = useNavigate()

  if (backTo === undefined) {
    return (
      <header className="px-gutter pt-6 pb-4">
        <h1 className="px-1 text-3xl font-bold tracking-tight">{title}</h1>
      </header>
    )
  }

  const goBack = () => {
    if (canGoBackInHistory()) void navigate(-1)
    else void navigate(backTo, { replace: true })
  }

  return (
    <header className="sticky top-0 z-10 grid min-h-14 grid-cols-[minmax(2.75rem,1fr)_minmax(0,auto)_minmax(2.75rem,1fr)] items-center gap-2 bg-background px-2 py-1">
      <button
        type="button"
        onClick={goBack}
        aria-label={t('common.back')}
        className="inline-flex size-11 items-center justify-center justify-self-start rounded-full outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted"
      >
        <ChevronLeft className="size-6" aria-hidden />
      </button>
      <h1 className="text-center text-lg font-semibold">{title}</h1>
      <div className="flex justify-self-end">{trailing}</div>
    </header>
  )
}
