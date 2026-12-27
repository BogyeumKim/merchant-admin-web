import { useSyncExternalStore } from 'react'
import { ArrowClockwise24Regular } from '@fluentui/react-icons/headless/svg/arrow-clockwise'

import { isNotReady, type ApiError } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { toDateKey, todayKey } from '@/shared/lib/date'
import { formatDateTimeLabel, formatTime } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'

import { Button } from './button'
import { usePullRefresh } from './pull-to-refresh'
import { ToolIcon } from './tool-icon'

type RefreshStatusProps = {
  /** 마지막으로 받아 온 시각(ms). TanStack Query `dataUpdatedAt`을 그대로 넘긴다(아직 없으면 0). */
  updatedAt: number
  /** 지금 다시 불러오는 중(`isFetching`). 아이콘이 돈다. */
  refreshing: boolean
  /**
   * 불러오지 못함(`isError`). 값 자리는 각 화면이 "-"로 두고, 이 줄 글자만 바뀐다.
   * 서버 API가 아직 없을 수 있는 자료는 오류(`error`)를 넘긴다: "준비 중"이면 ↻ 없이 그 글자만 보인다.
   */
  failed: boolean | ApiError | null
  /** 조회의 Promise를 돌려준다: 끌어당겨 새로고침(`<Page pullToRefresh>`)도 이것을 부르고 끝날 때까지 표시기를 둔다. */
  onRefresh: () => unknown
  className?: string
}

/** 화면을 켜 둔 채 날이 바뀌면 앱으로 돌아올 때 다시 그린다(조회는 하지 않는다). */
const onAppResume = (listener: () => void) => {
  document.addEventListener('visibilitychange', listener)
  return () => document.removeEventListener('visibilitychange', listener)
}

/**
 * 데이터 화면 맨 위 요약의 "13:07 기준 ↻" 줄(SOL "12월 소비 ↻", 당근페이 잔액 ↻).
 * 실패해도 배치를 바꾸지 않는다: 따로 나타나는 배너·[다시 시도] 버튼 없이 이 줄 글자만 "불러오지 못했어요"가 되고
 * 같은 ↻로 다시 불러온다. ↻은 무채색 도구 아이콘(`ToolIcon size="sm"`: 글리프 18로 옆 글자(14)와 어울리게, 앱과 같다. 누르는 영역은 44 그대로), 불러오는 동안 돈다(동작 줄이기면 돌지 않음).
 * 받은 날이 오늘이 아니면 날짜도 붙인다("12월 26일 14:40 기준").
 * 화면마다 따로 만들지 않고 이 컴포넌트 하나를 쓴다.
 */
export function RefreshStatus({ updatedAt, refreshing, failed, onRefresh, className }: RefreshStatusProps) {
  const t = useT()
  const locale = useLocale()
  const today = useSyncExternalStore(onAppResume, todayKey)
  const notReady = isNotReady(failed)
  const refresh = () => (refreshing || notReady ? undefined : onRefresh())
  usePullRefresh(refresh)
  const label = notReady
    ? t('common.notReady')
    : failed
      ? t('refresh.failed')
      : updatedAt > 0
        ? t('refresh.asOf', {
            time:
              toDateKey(new Date(updatedAt)) === today
                ? formatTime(updatedAt, locale)
                : formatDateTimeLabel(updatedAt, locale),
          })
        : t('common.loading')

  return (
    // 자리가 모자라면 ↻가 다음 줄로 내려간다(flex-wrap). 라벨 글자는 기본 흐름을 따른다.
    <div className={cn('flex flex-wrap items-center gap-1 text-sm text-muted-foreground', className)}>
      <span aria-live="polite">{label}</span>
      {!notReady && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('refresh.button')}
          aria-busy={refreshing}
          onClick={() => void refresh()}
          className="-my-2.5 text-muted-foreground"
        >
          <ToolIcon
            icon={ArrowClockwise24Regular}
            size="sm"
            className={cn(refreshing && 'animate-spin motion-reduce:animate-none')}
          />
        </Button>
      )}
    </div>
  )
}
