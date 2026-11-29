import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router'

import { useT } from '@/shared/i18n'
import { canGoBackInHistory } from '@/shared/lib/history'
import { cn } from '@/shared/lib/utils'

/** 한 컬럼 화면 틀. 폴더블·태블릿에서도 같은 한 컬럼을 가운데 둔다. 높이는 고정하지 않는다(큰 글씨 대응). */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cn('mx-auto w-full max-w-2xl pb-8', className)}>{children}</main>
}

type PageHeaderProps = {
  title: string
  /** 상세 화면이면 뒤로 갈 곳(히스토리가 없을 때). 탭 루트면 생략한다. */
  backTo?: string
}

export function PageHeader({ title, backTo }: PageHeaderProps) {
  const t = useT()
  const navigate = useNavigate()

  const goBack = () => {
    if (canGoBackInHistory()) void navigate(-1)
    else if (backTo) void navigate(backTo, { replace: true })
  }

  return (
    <header className="flex items-center gap-1 px-gutter pt-4 pb-2">
      {backTo !== undefined && (
        <button
          type="button"
          onClick={goBack}
          aria-label={t('common.back')}
          className="-ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronLeft className="size-6" aria-hidden />
        </button>
      )}
      <h1 className={cn('font-heading font-bold tracking-tight', backTo !== undefined ? 'text-lg' : 'text-2xl')}>
        {title}
      </h1>
    </header>
  )
}
