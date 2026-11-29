import type { ReactNode } from 'react'
import { HandCoins } from 'lucide-react'
import { useSearchParams } from 'react-router'

import {
  PREPAYMENT_FILTER_STATUSES,
  usePrepaymentsData,
  usePrepaymentSummaryData,
  type PrepaymentFilterStatus,
  type PrepaymentItem,
  type PrepaymentSummary,
} from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton, Skeleton } from '@/shared/ui/skeleton'

import { fill, formatMonthDay } from '../lib/settlement-format'
import { FillNodes } from '../ui/fill-nodes'
import { ListFooter } from '../ui/list-footer'
import { PrepaymentStatusBadge } from '../ui/status-badges'
import { NOWRAP_AMOUNT_CLASS } from '../ui/nowrap-amount'
import { WRAP_ROW_CLASS } from '../ui/wrap-row'

/**
 * `/settlement/prepayments`: 선지급(정산 전에 먼저 받은 돈)의 신청·지급·상환 현황.
 * 신청은 앱 홈의 신청 카드가 맡으므로 여기에는 신청 버튼을 두지 않는다(docs/pending-decisions.md).
 */
export function PrepaymentsPage() {
  const t = useT()
  const [searchParams, setSearchParams] = useSearchParams()
  const status =
    PREPAYMENT_FILTER_STATUSES.find((value) => value === searchParams.get('status')) ??
    ('all' satisfies PrepaymentFilterStatus)

  const summary = usePrepaymentSummaryData()
  const list = usePrepaymentsData({ status })
  const items = list.data?.pages.flatMap((page) => page.items) ?? []

  return (
    <Page>
      <PageHeader title={t('menu.prepayments')} backTo="/settlement" />
      <PageContent>
        {summary.isPending ? (
          <div role="status" aria-busy>
            <span className="sr-only">{t('common.loading')}</span>
            <Card>
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-44" />
              <Skeleton className="h-4 w-36" />
            </Card>
          </div>
        ) : summary.error ? (
          <Card padding="none">
            <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
          </Card>
        ) : (
          <SummaryCard summary={summary.data} />
        )}

        <ChipGroup<PrepaymentFilterStatus>
          label={t('settle.pre.filter')}
          options={PREPAYMENT_FILTER_STATUSES.map((value) => ({ value, label: t(`settle.pre.filter.${value}`) }))}
          value={status}
          onValueChange={(value) => {
            const next = new URLSearchParams(searchParams)
            next.set('status', value)
            setSearchParams(next, { replace: true })
          }}
        />

        {list.isPending ? (
          <ListSkeleton rows={5} icon={false} />
        ) : list.error && items.length === 0 ? (
          <Card padding="none">
            <ErrorState error={list.error} onRetry={() => void list.refetch()} />
          </Card>
        ) : items.length === 0 ? (
          <Card padding="none">
            <EmptyState icon={HandCoins} title={t('settle.pre.empty')} description={t('settle.pre.applyHint')} />
          </Card>
        ) : (
          <>
            <Card
              padding="list"
              aria-busy={list.isPlaceholderData}
              className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}
            >
              <RowList inset="none">
                {items.map((item) => (
                  <li key={item.id}>
                    <PrepaymentRow item={item} />
                  </li>
                ))}
              </RowList>
            </Card>
            <ListFooter
              hasNextPage={list.hasNextPage}
              isFetchingNextPage={list.isFetchingNextPage}
              isFetchNextPageError={list.isFetchNextPageError}
              fetchNextPage={() => void list.fetchNextPage()}
            />
          </>
        )}
      </PageContent>
    </Page>
  )
}

function SummaryCard({ summary }: { summary: PrepaymentSummary }) {
  const t = useT()
  const locale = useLocale()
  return (
    <Card>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground">{t('settle.pre.outstanding')}</p>
        <p className={NOWRAP_AMOUNT_CLASS}>
          <Amount value={summary.outstanding} />
        </p>
        <p className="text-base font-medium">
          {[
            summary.nextRepayDate &&
              fill(t('settle.pre.nextRepay'), { date: formatMonthDay(summary.nextRepayDate, locale) }),
            fill(t('settle.pre.activeCount'), { n: summary.activeCount }),
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      <p className="text-sm text-muted-foreground">{t('settle.pre.applyHint')}</p>
    </Card>
  )
}

/** 행: 지급(신청)일 / 이용료와 상환 진행 / 선지급 금액 + 상태. */
function PrepaymentRow({ item }: { item: PrepaymentItem }) {
  const t = useT()
  const locale = useLocale()
  const day = (key: string) => formatMonthDay(key, locale)

  const title = item.paidDate
    ? fill(t('settle.pre.paidOn'), { date: day(item.paidDate) })
    : fill(t('settle.pre.requestedOn'), { date: day(item.requestedDate) })

  let progress: ReactNode
  if (item.status === 'requested') progress = t('settle.pre.waiting')
  else if (item.status === 'paid' && item.nextRepayDate)
    progress = fill(t('settle.pre.repayStarts'), { date: day(item.nextRepayDate) })
  else if (item.status === 'repaying')
    progress = (
      <FillNodes
        template={t('settle.pre.repayProgress')}
        vars={{ repaid: <Amount value={item.repaidAmount} />, total: <Amount value={item.repayTotal} /> }}
      />
    )
  else if (item.repayEndDate) progress = fill(t('settle.pre.repaidOn'), { date: day(item.repayEndDate) })

  return (
    <ListRow
      className={WRAP_ROW_CLASS}
      to={`/settlement/prepayments/${item.id}`}
      title={title}
      description={
        <>
          <span className="block">
            <FillNodes template={t('settle.pre.feeLine')} vars={{ fee: <Amount value={item.fee} /> }} />
          </span>
          {progress && <span className="block">{progress}</span>}
        </>
      }
      value={<Amount value={item.amount} />}
      // 진행 중 상태에만 배지를 붙인다. 상환완료는 끝난 건이라 배지 없이 둔다.
      valueDescription={item.status === 'repaid' ? undefined : <PrepaymentStatusBadge status={item.status} />}
    />
  )
}
