import { useEffect, useRef } from 'react'

import { useT } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'

type LoadMoreFooterProps = {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  /** 다음 페이지 요청이 실패했을 때(`useInfiniteQuery`의 `isFetchNextPageError`). 자동으로 다시 부르지 않는다. */
  isFetchNextPageError: boolean
  onLoadMore: () => void
  /** 끝까지 불러왔을 때 문구. 기본 "모두 불러왔어요". */
  endLabel?: string
}

/**
 * 무한 스크롤 목록의 맨 아래. 보이기 400px 전부터 다음 페이지를 부른다(IntersectionObserver).
 * 상태: 추가 로딩(스켈레톤) / 실패(다시 시도 버튼, 자동 재시도 없음) / 끝까지 불러옴(작은 회색 문구).
 * 첫 로딩·빈 상태·전체 실패는 화면이 따로 그린다.
 */
export function LoadMoreFooter({
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  onLoadMore,
  endLabel,
}: LoadMoreFooterProps) {
  const t = useT()
  const sentinelRef = useRef<HTMLDivElement>(null)
  // 관찰자를 다시 만들지 않도록 최신 콜백만 바꿔 끼운다.
  const loadMoreRef = useRef(onLoadMore)
  useEffect(() => {
    loadMoreRef.current = onLoadMore
  })

  const canAutoLoad = hasNextPage && !isFetchingNextPage && !isFetchNextPageError

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !canAutoLoad) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMoreRef.current()
      },
      { rootMargin: '400px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [canAutoLoad])

  if (isFetchNextPageError) {
    return (
      <div role="alert" className="flex flex-col items-center gap-2 py-4 text-center">
        <p className="text-sm text-muted-foreground">{t('list.loadMoreFailed')}</p>
        <Button variant="secondary" size="sm" onClick={onLoadMore}>
          {t('common.retry')}
        </Button>
      </div>
    )
  }

  if (isFetchingNextPage) {
    return (
      <div role="status" className="flex flex-col gap-2 py-2">
        <span className="sr-only">{t('list.loadingMore')}</span>
        <Skeleton className="h-4 w-3/5" />
        <Skeleton className="h-4 w-2/5" />
      </div>
    )
  }

  if (hasNextPage) return <div ref={sentinelRef} aria-hidden className="h-px" />

  return <p className="py-4 text-center text-sm text-muted-foreground">{endLabel ?? t('list.end')}</p>
}
