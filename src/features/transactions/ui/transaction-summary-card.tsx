import type { UseQueryResult } from '@tanstack/react-query'

import { BIG_AMOUNT_CLASS, formatCount, type TransactionSummary } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'

/**
 * 거래내역 위 요약: 순매출(크게) + 승인 합계·취소 합계(건수 포함). 필터 결과 전체 기준이다(받은 페이지만이 아님).
 * 줄은 "이름 … 값"이고 큰 글씨에서는 값이 다음 줄로 내려간다(두 칸 격자를 쓰지 않아 375px·175%에서도 안 잘림).
 */
export function TransactionSummaryCard({ query }: { query: UseQueryResult<TransactionSummary> }) {
  const t = useT()
  const locale = useLocale()
  const { data, error, refetch, isPlaceholderData } = query

  if (!data) {
    if (error) {
      return (
        <Card role="alert" className="gap-2">
          <p className="text-base">{t('tx.summary.error')}</p>
          <Button variant="secondary" size="sm" className="self-start" onClick={() => void refetch()}>
            {t('common.retry')}
          </Button>
        </Card>
      )
    }
    return (
      <Card className="gap-3" aria-busy>
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
      </Card>
    )
  }

  return (
    <Card
      aria-busy={isPlaceholderData}
      className={cn(
        '@container gap-4 transition-opacity motion-reduce:transition-none',
        isPlaceholderData && 'opacity-60',
      )}
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="text-sm font-medium text-muted-foreground">{t('tx.summary.net')}</h2>
          <span className="text-sm text-muted-foreground tabular-nums">{formatCount(t, data.totalCount, locale)}</span>
        </div>
        <p className={BIG_AMOUNT_CLASS}>
          <Amount value={data.netAmount} />
        </p>
      </div>
      <div className="h-px bg-separator" aria-hidden />
      <dl className="flex flex-col gap-2">
        <SummaryLine
          label={t('tx.summary.approved')}
          count={formatCount(t, data.approvedCount, locale)}
          value={data.approvedAmount}
        />
        <SummaryLine
          label={t('tx.summary.canceled')}
          count={formatCount(t, data.canceledCount, locale)}
          // 0이면 "-0원"이 되지 않게 부호를 붙이지 않는다.
          value={data.canceledAmount === 0 ? 0 : -data.canceledAmount}
        />
      </dl>
    </Card>
  )
}

function SummaryLine({ label, count, value }: { label: string; count: string; value: number }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <dt className="text-base text-muted-foreground">
        {label} <span className="text-sm tabular-nums">{count}</span>
      </dt>
      <dd className="ml-auto text-base font-semibold">
        <Amount value={value} />
      </dd>
    </div>
  )
}
