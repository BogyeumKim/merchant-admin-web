import { isNotReady, type ApiError } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'

import { Button } from './button'
import { Spinner } from './spinner'

type LoadFailedRetryProps = {
  /** 다시 불러오는 중(`isFetching`). 버튼 안에 도는 표시를 두고 연타를 무시한다. */
  retrying: boolean
  onRetry: () => void
  /** 서버 API가 아직 없을 수 있는 자료면 넘긴다: "준비 중"이면 버튼 없이 그 글자만 보인다. */
  error?: ApiError | null
  /** 무엇을 못 불러왔는지 따로 알려야 할 때. 기본은 "불러오지 못했어요". */
  message?: string
  className?: string
}

/**
 * 상세 화면이 불러오지 못했을 때의 다시 시도 자리 하나(사용자 결정 2026-12-07).
 * 상세에는 "HH:mm 기준 ↻" 줄을 두지 않으므로(토스 상세처럼) 실패했을 때만 이 줄이 첫 카드 맨 아래에 나타난다:
 * 배치는 그대로, 값 자리는 "-"(`ValueUnavailable`), 여기에 "불러오지 못했어요" + [다시 시도](tonal, 오류의 다음 행동).
 * 목록·요약 화면은 지금처럼 `RefreshStatus`를 쓴다. 상세마다 따로 만들지 않고 이 부품 하나를 쓴다.
 * 큰 글씨에서 한 줄에 안 들어가면 버튼이 다음 줄로 내려간다.
 */
export function LoadFailedRetry({ retrying, onRetry, error, message, className }: LoadFailedRetryProps) {
  const t = useT()
  if (isNotReady(error)) return <p className={cn('text-sm text-muted-foreground', className)}>{t('common.notReady')}</p>
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-x-4 gap-y-2', className)}>
      <p role="alert" className="text-sm text-muted-foreground">
        {message ?? t('refresh.failed')}
      </p>
      <Button
        variant="tonal"
        size="sm"
        aria-busy={retrying}
        onClick={() => {
          if (!retrying) onRetry()
        }}
      >
        {retrying && <Spinner aria-hidden role="presentation" />}
        {t('common.retry')}
      </Button>
    </div>
  )
}
