import { RotateCw } from 'lucide-react'

import { useT } from '@/shared/i18n'
import { formatTime } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'

import { Button } from './button'

type RefreshStatusProps = {
  /** 마지막으로 받아 온 시각(ms). TanStack Query `dataUpdatedAt`을 그대로 넘긴다(아직 없으면 0). */
  updatedAt: number
  /** 지금 다시 불러오는 중(`isFetching`). 아이콘이 돈다. */
  refreshing: boolean
  /** 불러오지 못함(`isError`). 값 자리는 각 화면이 "-"로 두고, 이 줄 글자만 바뀐다. */
  failed: boolean
  onRefresh: () => void
  className?: string
}

/**
 * 데이터 화면 맨 위 요약의 "13:07 기준 ↻" 줄(SOL "12월 소비 ↻", 당근페이 잔액 ↻).
 * 실패해도 배치를 바꾸지 않는다: 따로 나타나는 배너·[다시 시도] 버튼 없이 이 줄 글자만 "불러오지 못했어요"가 되고
 * 같은 ↻로 다시 불러온다. ↻은 무채색 도구 아이콘(글리프 24, 누르는 영역 44), 불러오는 동안 돈다(동작 줄이기면 돌지 않음).
 * 화면마다 따로 만들지 않고 이 컴포넌트 하나를 쓴다.
 */
export function RefreshStatus({ updatedAt, refreshing, failed, onRefresh, className }: RefreshStatusProps) {
  const t = useT()
  const locale = useLocale()
  const label = failed
    ? t('refresh.failed')
    : updatedAt > 0
      ? t('refresh.asOf', { time: formatTime(updatedAt, locale) })
      : t('common.loading')

  return (
    <div className={cn('flex items-center gap-1 text-sm text-muted-foreground', className)}>
      <span aria-live="polite">{label}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('refresh.button')}
        aria-busy={refreshing}
        onClick={() => {
          if (!refreshing) onRefresh()
        }}
        className="-my-2.5 text-muted-foreground"
      >
        <RotateCw
          aria-hidden
          className={cn('size-6', refreshing && 'animate-spin motion-reduce:animate-none')}
          strokeWidth={2}
        />
      </Button>
    </div>
  )
}
