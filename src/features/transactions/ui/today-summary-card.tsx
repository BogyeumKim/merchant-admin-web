import type { MouseEvent } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

import {
  BIG_AMOUNT_CLASS,
  fillTemplate,
  useTransactionSummaryData,
  type TransactionSummary,
} from '@/entities/transaction'
import type { Locale } from '@/shared/bridge'
import { useT, type MessageKey } from '@/shared/i18n'
import { periodRange } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'

type Translate = (key: MessageKey) => string

/** 어제 대비 증감 문구. 비교 값이 없거나 어제가 0 이하면 비율이 뜻이 없어 그리지 않는다. */
function changeText(t: Translate, locale: Locale, summary: TransactionSummary): string | null {
  const previous = summary.previousNetAmount
  if (previous === null || previous <= 0) return null
  const rate = Math.round(((summary.netAmount - previous) / previous) * 100)
  if (rate === 0) return t('tx.today.sameAsYesterday')
  return fillTemplate(t('tx.today.vsYesterday'), {
    rate: `${rate > 0 ? '+' : '-'}${formatNumber(Math.abs(rate), locale)}%`,
  })
}

/**
 * 거래 탭 첫 화면 "오늘 거래" 카드: 순매출(크게), 승인·취소 건수, 어제 대비. 카드 전체가 거래내역(오늘)으로 가는 링크다.
 * 거래내역 요약 API를 오늘 기간으로 재사용한다. 0건이면 "오늘은 아직 거래가 없어요".
 */
export function TodaySummaryCard({ merchantId }: { merchantId: string | undefined }) {
  const t = useT()
  const locale = useLocale()
  const query = useTransactionSummaryData({ ...periodRange('today'), merchantId })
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
        <span className="sr-only">{t('common.loading')}</span>
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </Card>
    )
  }

  const search = new URLSearchParams({ period: 'today' })
  if (merchantId) search.set('merchant', merchantId)
  const guard = (event: MouseEvent) => {
    if (!tryAcquireNavigation()) event.preventDefault()
  }
  const change = changeText(t, locale, data)

  return (
    <Link
      to={`/transactions/history?${search.toString()}`}
      onClick={guard}
      aria-busy={isPlaceholderData}
      className={cn(
        '@container flex flex-col gap-4 rounded-2xl bg-card p-6 text-card-foreground transition-[background-color,opacity] outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted motion-reduce:transition-none',
        isPlaceholderData && 'opacity-60',
      )}
    >
      <span className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 text-lg font-semibold">{t('tx.today.title')}</h2>
        <ChevronRight className="-mr-1 size-5 shrink-0 text-muted-foreground" aria-hidden />
      </span>
      {data.totalCount === 0 ? (
        <p className="text-base text-muted-foreground">{t('tx.today.empty')}</p>
      ) : (
        <>
          <span className="flex flex-col gap-1">
            <span className="text-sm text-muted-foreground">{t('tx.today.net')}</span>
            <span className={BIG_AMOUNT_CLASS}>
              <Amount value={data.netAmount} />
            </span>
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-sm text-muted-foreground tabular-nums">
              {fillTemplate(t('tx.today.counts'), {
                approved: formatNumber(data.approvedCount, locale),
                canceled: formatNumber(data.canceledCount, locale),
              })}
            </span>
            {change && <span className="text-sm font-medium tabular-nums">{change}</span>}
          </span>
        </>
      )}
    </Link>
  )
}
