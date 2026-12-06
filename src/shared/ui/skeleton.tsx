import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'

import { Card } from './card'

/** 자리표시 막대. 크기는 rem 클래스로 준다(글자가 커지면 같이 커진다). 움직임 줄이기 설정이면 깜빡이지 않는다. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('rounded-md bg-muted motion-safe:animate-pulse', className)} />
}

/**
 * 목록 첫 로딩(`isPending`): `ListRow`와 같은 모양의 카드라 데이터가 와도 자리가 흔들리지 않는다.
 * 캐시가 있으면 TanStack Query가 바로 데이터를 주므로 다시 들어올 때는 보이지 않는다.
 */
export function ListSkeleton({ rows = 5, icon = true }: { rows?: number; icon?: boolean }) {
  const t = useT()
  return (
    <div role="status" aria-busy>
      <span className="sr-only">{t('common.loading')}</span>
      <Card padding="list">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex min-h-18 items-center gap-4 px-6 py-4">
            {icon && <Skeleton className="size-[40px] rounded-[12px]" />}
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
            </div>
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </Card>
    </div>
  )
}
