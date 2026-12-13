import { useEffect, useEffectEvent, type RefObject } from 'react'
import { useInView } from 'react-intersection-observer'

import { useT } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { ListSkeleton } from '@/shared/ui/skeleton'

/** 바닥에 닿기 이만큼 전에 다음 페이지를 부른다(스크롤이 멈칫하지 않게). 모든 무한 스크롤 목록이 같은 값을 쓴다. */
const PREFETCH_ROOT_MARGIN = '600px 0px'

type LoadMoreFooterProps = {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  /** 다음 페이지 요청이 실패했을 때(`useInfiniteQuery`의 `isFetchNextPageError`). 자동으로 다시 부르지 않는다. */
  isFetchNextPageError: boolean
  onLoadMore: () => void
  /** 끝까지 불러왔을 때 문구. 기본 "모두 불러왔어요". */
  endLabel?: string
  /**
   * 지금까지 받은 페이지 수(`query.data?.pages.length`). 1이면 끝 문구를 두지 않는다: 한 화면에 다 보이는 짧은 목록
   * (예: 가맹점 2곳)에 "2곳을 모두 불러왔어요"는 더 불러올 것이 있었던 것처럼 읽힌다(토스·당근도 짧은 목록엔 끝 표시가 없다).
   * 넘기지 않으면 지금처럼 늘 보인다.
   */
  pageCount?: number
  /** 추가 로딩 스켈레톤에 아이콘 자리를 둘지(행에 아이콘 배지가 있는 목록). 기본 false. */
  skeletonIcon?: boolean
  /**
   * 목록이 화면이 아닌 자기 스크롤 칸(시트 본문 등) 안에 있으면 그 칸. 미리 불러오기 여백(600px)을 그 칸 기준으로 잰다.
   * 없으면 화면(viewport) 기준. 칸 안에서 root 없이도 감시점이 보이면 불리지만, 미리 불러오기 여백이 먹지 않는다.
   */
  scrollRoot?: RefObject<Element | null>
}

/**
 * 무한 스크롤 목록의 맨 아래. 목록과 같은 세로 흐름(`flex flex-col gap-*`) 안, 마지막 카드 다음에 둔다.
 * - 미리 불러오기: 보이기 600px 전부터 다음 페이지를 부른다(`react-intersection-observer`의 `useInView`, TanStack Query 무한 스크롤 예제와 같은 방식).
 * - 추가 로딩: 행 모양 스켈레톤 2줄.
 * - 실패: 받은 목록은 그대로 두고 문구 + [다시 시도]. 자동 재시도 없음.
 * - 끝까지 불러옴: 작은 회색 문구. 페이지가 하나뿐이면(`pageCount` 1) 두지 않는다.
 * 첫 로딩·빈 상태·전체 실패는 화면이 따로 그린다.
 *
 * 예: `<LoadMoreFooter hasNextPage={q.hasNextPage} isFetchingNextPage={q.isFetchingNextPage}
 *       isFetchNextPageError={q.isFetchNextPageError} onLoadMore={() => void q.fetchNextPage()}
 *       pageCount={q.data?.pages.length} />`
 */
export function LoadMoreFooter({
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  onLoadMore,
  endLabel,
  pageCount,
  skeletonIcon = false,
  scrollRoot,
}: LoadMoreFooterProps) {
  const t = useT()
  const { ref: sentinelRef, inView } = useInView({
    root: scrollRoot?.current ?? null,
    rootMargin: PREFETCH_ROOT_MARGIN,
  })
  // 호출부가 매 렌더 새 화살표 함수를 넘겨도 효과가 다시 돌며 두 번 부르지 않게, 최신 콜백만 효과 밖에서 읽는다.
  const loadMore = useEffectEvent(onLoadMore)

  const canAutoLoad = hasNextPage && !isFetchingNextPage && !isFetchNextPageError

  // 감시점은 추가 로딩 중엔 스켈레톤으로 바뀌었다가 다시 붙는다. 한 페이지를 받은 뒤에도 감시점이 여전히 보이는 범위면
  // 새로 붙은 감시점이 곧바로 inView가 되어 한 번 더 부른다(화면을 채울 때까지 이어서 불러온다).
  useEffect(() => {
    if (inView && canAutoLoad) loadMore()
  }, [inView, canAutoLoad])

  if (isFetchNextPageError) {
    return (
      <div role="alert" className="flex flex-col items-center gap-2 py-2 text-center">
        <p className="text-sm text-muted-foreground">{t('list.loadMoreFailed')}</p>
        {/* 오류의 행동은 tonal(버튼 위계 규칙). */}
        <Button variant="tonal" size="sm" onClick={onLoadMore}>
          {t('common.retry')}
        </Button>
      </div>
    )
  }

  if (isFetchingNextPage) return <ListSkeleton rows={2} icon={skeletonIcon} />

  if (hasNextPage) return <div ref={sentinelRef} aria-hidden className="h-px" />

  if (pageCount === 1) return null

  return <p className="py-2 text-center text-sm text-muted-foreground">{endLabel ?? t('list.end')}</p>
}
