import { useEffect, useRef, type ReactNode } from 'react'
import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query'

import type { CursorPage } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { groupByDay } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { DateGroupHeader } from '@/shared/ui/date-group-header'
import { ErrorState } from '@/shared/ui/error-state'
import { RowList } from '@/shared/ui/list-row'
import { ListSkeleton } from '@/shared/ui/skeleton'

type InfiniteDayListProps<T> = {
  query: UseInfiniteQueryResult<InfiniteData<CursorPage<T>>>
  /** 묶음 기준 시각(ISO). 서버 정렬(최신순)과 같은 값이어야 한다. */
  getTime: (item: T) => string
  getKey: (item: T) => string
  renderRow: (item: T) => ReactNode
  /** 날짜 묶음 제목 오른쪽 요약(그날 건수·합계). */
  daySummary?: (dateKey: string) => ReactNode
  /** 결과가 없을 때 카드 안에 넣을 내용(`EmptyState`). */
  empty: ReactNode
}

/** 바닥에 닿기 전에 미리 다음 페이지를 부른다(스크롤이 멈칫하지 않게). */
const PREFETCH_MARGIN = '600px 0px'

/**
 * 거래 탭 목록 공통 본문: 날짜별 묶음(제목 + 카드 하나) + 커서 무한 스크롤.
 * 상태: 첫 로딩 스켈레톤 / 전체 오류(재시도) / 빈 결과 / 필터 변경 중(이전 목록 흐리게) /
 * 다음 페이지 로딩(스켈레톤) / 다음 페이지 오류(받은 목록은 두고 아래에 재시도) / 끝까지 불러옴.
 */
export function InfiniteDayList<T>({ query, getTime, getKey, renderRow, daySummary, empty }: InfiniteDayListProps<T>) {
  const t = useT()
  const sentinelRef = useRef<HTMLDivElement>(null)
  const { data, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage, isFetchNextPageError } = query

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !hasNextPage || isFetchingNextPage || isFetchNextPageError) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage()
      },
      { rootMargin: PREFETCH_MARGIN },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage, data])

  if (!data) {
    if (error) {
      return (
        <Card padding="none">
          <ErrorState error={error} onRetry={() => void refetch()} />
        </Card>
      )
    }
    return <ListSkeleton rows={6} />
  }

  const items = data.pages.flatMap((page) => page.items)
  if (items.length === 0) {
    return (
      <div aria-busy={query.isPlaceholderData} className={cn(query.isPlaceholderData && 'opacity-60')}>
        <Card padding="none">{empty}</Card>
      </div>
    )
  }

  return (
    <div
      aria-busy={query.isPlaceholderData}
      className={cn(
        'flex flex-col gap-6 transition-opacity motion-reduce:transition-none',
        query.isPlaceholderData && 'opacity-60',
      )}
    >
      {groupByDay(items, getTime).map((group) => (
        <section key={group.dateKey} className="flex flex-col gap-2">
          <DateGroupHeader dateKey={group.dateKey} summary={daySummary?.(group.dateKey)} />
          <Card padding="list">
            <RowList>
              {group.items.map((item) => (
                <li key={getKey(item)}>{renderRow(item)}</li>
              ))}
            </RowList>
          </Card>
        </section>
      ))}

      {isFetchingNextPage && <ListSkeleton rows={2} />}
      {isFetchNextPageError && (
        <Card className="items-center text-center" role="alert">
          <p className="text-base">{t('tx.list.loadMoreError')}</p>
          <Button variant="secondary" onClick={() => void fetchNextPage()}>
            {t('common.retry')}
          </Button>
        </Card>
      )}
      {!hasNextPage && <p className="py-2 text-center text-sm text-muted-foreground">{t('tx.list.end')}</p>}
      <div ref={sentinelRef} aria-hidden />
    </div>
  )
}
