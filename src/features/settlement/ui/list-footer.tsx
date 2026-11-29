import { useEffect, useRef } from 'react'

import { useT } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { ListSkeleton } from '@/shared/ui/skeleton'

type ListFooterProps = {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  fetchNextPage: () => void
}

/**
 * 무한 스크롤 목록 끝. 바닥 근처에 오면 다음 페이지를 받고(추가 로딩 스켈레톤),
 * 실패하면 [다시 시도], 다 받았으면 "모두 불러왔어요". 자동 로딩이 안 되는 환경을 위해 버튼도 남긴다.
 */
export function ListFooter({ hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage }: ListFooterProps) {
  const t = useT()
  const sentinel = useRef<HTMLDivElement>(null)
  const canAutoLoad = hasNextPage && !isFetchingNextPage && !isFetchNextPageError

  useEffect(() => {
    const node = sentinel.current
    if (!node || !canAutoLoad) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) fetchNextPage()
      },
      { rootMargin: '0px 0px 320px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [canAutoLoad, fetchNextPage])

  if (isFetchingNextPage) return <ListSkeleton rows={2} icon={false} />

  if (isFetchNextPageError) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 py-2 text-center">
        <p className="text-sm text-muted-foreground">{t('settle.list.loadMoreError')}</p>
        <Button variant="secondary" size="sm" onClick={fetchNextPage}>
          {t('common.retry')}
        </Button>
      </div>
    )
  }

  if (hasNextPage) {
    return (
      <div ref={sentinel} className="flex justify-center">
        <Button variant="ghost" size="sm" onClick={fetchNextPage}>
          {t('settle.list.loadMore')}
        </Button>
      </div>
    )
  }

  return <p className="py-2 text-center text-sm text-muted-foreground">{t('settle.list.end')}</p>
}
