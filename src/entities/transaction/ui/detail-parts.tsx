import type { ReactNode } from 'react'
import { SearchX } from 'lucide-react'

import type { ApiError } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { Amount } from '@/shared/ui/amount'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { Skeleton } from '@/shared/ui/skeleton'

import { BIG_AMOUNT_CLASS } from './big-amount'

/**
 * 거래 탭 상세 화면(거래·실패·취소 요청) 공통 조각.
 * 맨 위 카드에 금액을 크게, 아래 묶음 카드에 "항목 이름 — 값" 줄을 둔다.
 */

type DetailHeroProps = {
  /** 금액 위 작은 글자(상품명·가맹점 등) */
  caption: string
  amount: number
  canceled?: boolean
  /** 금액 아래 줄(상태 배지, 부분취소 금액 등) */
  children?: ReactNode
}

export function DetailHero({ caption, amount, canceled = false, children }: DetailHeroProps) {
  return (
    <Card className="@container gap-2">
      <p className="text-sm text-muted-foreground">{caption}</p>
      <p className={BIG_AMOUNT_CLASS}>
        <Amount value={amount} canceled={canceled} />
      </p>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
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

/** 상세 조회 실패. 404(기간이 지났거나 없는 id)는 재시도 없이 안내만 한다. */
export function DetailError({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  const t = useT()
  return (
    <Card padding="none">
      {error.status === 404 ? (
        <EmptyState icon={SearchX} title={t('tx.detail.notFound')} description={t('tx.detail.notFoundBody')} />
      ) : (
        <ErrorState error={error} onRetry={onRetry} />
      )}
    </Card>
  )
}
