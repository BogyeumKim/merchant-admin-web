import type { ReactNode } from 'react'
import { SearchX } from 'lucide-react'

import type { ApiError } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { Amount } from '@/shared/ui/amount'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { MissingValue } from '@/shared/ui/error-state'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { Skeleton } from '@/shared/ui/skeleton'

/**
 * 거래 탭 상세 화면(거래·실패·취소 요청·현금영수증·발송 건) 공통 조각.
 * 맨 위 카드에 금액을 크게(+ 늘 보이는 "HH:mm 기준 ↻"), 아래 묶음 카드에 "항목 이름 — 값" 줄을 둔다.
 */

/** "HH:mm 기준 ↻" 줄에 필요한 것만. 상세 조회 훅(`useQuery`) 결과를 그대로 넘긴다. */
export type DetailQuery = {
  dataUpdatedAt: number
  isFetching: boolean
  isError: boolean
  refetch: () => Promise<unknown>
}

function DetailRefresh({ query }: { query: DetailQuery }) {
  return (
    <RefreshStatus
      updatedAt={query.dataUpdatedAt}
      refreshing={query.isFetching}
      failed={query.isError}
      onRefresh={() => void query.refetch()}
    />
  )
}

type DetailHeroProps = {
  /** 금액 위 작은 글자(상품명·가맹점 등) */
  caption: string
  amount: number
  canceled?: boolean
  /** 금액 아래 줄(상태 배지, 부분취소 금액 등) */
  children?: ReactNode
  /** 맨 아래 "HH:mm 기준 ↻" 줄(늘 보인다). */
  query: DetailQuery
}

export function DetailHero({ caption, amount, canceled = false, children, query }: DetailHeroProps) {
  return (
    <Card className="gap-2">
      <p className="text-sm text-muted-foreground">{caption}</p>
      <Amount size="hero" value={amount} canceled={canceled} />
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      <DetailRefresh query={query} />
    </Card>
  )
}

export type DetailItem = { label: string; value: ReactNode }

/**
 * 항목 목록(`dl`). 이름은 왼쪽 회색, 값은 오른쪽. 큰 글씨에서 한 줄에 안 들어가면 값이 다음 줄로 내려간다.
 * `Section padding="list"` 안에 둔다.
 */
export function DetailList({ items }: { items: readonly (DetailItem | false | null)[] }) {
  return (
    <dl className="flex flex-col">
      {items.map(
        (item) =>
          item && (
            <div key={item.label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-6 py-3">
              <dt className="text-base text-muted-foreground">{item.label}</dt>
              <dd className="ml-auto min-w-0 text-right text-base font-medium break-words tabular-nums">
                {item.value}
              </dd>
            </div>
          ),
      )}
    </dl>
  )
}

/** 상세 첫 로딩: 위 금액 카드와 항목 카드 모양 그대로(데이터가 와도 자리가 흔들리지 않게). */
export function DetailSkeleton() {
  const t = useT()
  return (
    <div role="status" aria-busy className="flex flex-col gap-6">
      <span className="sr-only">{t('common.loading')}</span>
      <Card className="gap-3">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </Card>
      <Card className="gap-5">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex justify-between gap-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </Card>
    </div>
  )
}

type DetailErrorProps = {
  error: ApiError
  query: DetailQuery
  /** 404 안내. 화면마다 대상 이름이 달라(현금영수증·발송 건) 바꿔 넣는다. 기본은 거래. */
  notFound?: { title: string; description?: string }
}

/**
 * 상세 조회 실패. 404(기간이 지났거나 없는 id)는 다시 불러와도 같아서 빈 상태 안내만 한다.
 * 그 밖의 실패는 배치를 바꾸지 않는다: 금액 카드 틀에 값만 "-"(스크린리더 "불러오지 못함")이고
 * 맨 아래 줄이 "불러오지 못했어요 ↻"가 된다(따로 나타나는 배너·[다시 시도] 버튼 없음).
 */
export function DetailError({ error, query, notFound }: DetailErrorProps) {
  const t = useT()
  if (error.status === 404) {
    return (
      <Card padding="none">
        <EmptyState
          icon={SearchX}
          title={notFound?.title ?? t('tx.detail.notFound')}
          description={notFound ? notFound.description : t('tx.detail.notFoundBody')}
        />
      </Card>
    )
  }
  return (
    <Card className="gap-2">
      <p className="text-sm text-muted-foreground">
        <MissingValue />
      </p>
      <p className="text-3xl font-bold">
        <MissingValue />
      </p>
      <DetailRefresh query={query} />
    </Card>
  )
}
