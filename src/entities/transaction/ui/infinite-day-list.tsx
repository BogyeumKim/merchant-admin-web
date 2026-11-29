import type { ReactNode } from 'react'
import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query'

import type { CursorPage } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Card } from '@/shared/ui/card'
import { DayGroupedList } from '@/shared/ui/day-grouped-list'
import { ErrorState } from '@/shared/ui/error-state'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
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

/**
 * 거래 탭 목록 공통 본문: 쿼리 상태를 나눠 공용 `DayGroupedList` + `LoadMoreFooter`에 넘긴다.
 * 상태: 첫 로딩 스켈레톤 / 전체 오류(재시도) / 빈 결과 / 필터 변경 중(이전 목록 흐리게) /
 * 다음 페이지 로딩·오류·끝까지 불러옴(`LoadMoreFooter`).
 */
export function InfiniteDayList<T>({ query, getTime, getKey, renderRow, daySummary, empty }: InfiniteDayListProps<T>) {
  const t = useT()
  const { data, error, refetch } = query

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
    <DayGroupedList
      items={items}
      getTime={getTime}
      getKey={getKey}
      renderRow={renderRow}
      daySummary={daySummary}
      inset="icon"
      busy={query.isPlaceholderData}
      footer={
        <LoadMoreFooter
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          isFetchNextPageError={query.isFetchNextPageError}
          onLoadMore={() => void query.fetchNextPage()}
          endLabel={t('tx.list.end')}
          skeletonIcon
        />
      }
    />
  )
}
