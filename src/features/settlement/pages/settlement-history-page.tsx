import { useMemo } from 'react'
import { Wallet } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'

import {
  SETTLEMENT_BASES,
  useSettlementsData,
  useSettlementSummaryData,
  type SettlementBasis,
  type SettlementSummary,
} from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { addDays, periodRange, todayKey } from '@/shared/lib/date'
import { formatDayHeading } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton, Skeleton } from '@/shared/ui/skeleton'

import { accountText, fill, formatDateRange, formatMonth } from '../lib/settlement-format'
import { ListFooter } from '../ui/list-footer'
import { SettlementStatusBadge } from '../ui/status-badges'
import { NOWRAP_AMOUNT_CLASS } from '../ui/nowrap-amount'
import { WRAP_ROW_CLASS } from '../ui/wrap-row'

/** 정산 내역 기간 칩. "오늘"은 입금이 하루 한 번이라 의미가 적어 뺐다. */
const PERIODS = ['week', 'month', 'threeMonths'] as const
type Period = (typeof PERIODS)[number]

/** 입금일 기준이면 앞으로 들어올 돈도 보이게 오늘 이후 7일까지 넓힌다(docs/pending-decisions.md). */
const UPCOMING_DAYS = 7

const pick = <T extends string>(options: readonly T[], value: string | null, fallback: T): T =>
  options.find((option) => option === value) ?? fallback

/** `/settlement/history`: 위 요약(다음 입금·이번 달 합계) → 보류 배너 → 기준·기간 칩 → 입금일별 목록. */
export function SettlementHistoryPage() {
  const t = useT()
  const locale = useLocale()
  const [searchParams, setSearchParams] = useSearchParams()
  const basis = pick(SETTLEMENT_BASES, searchParams.get('basis'), 'deposit')
  const period = pick(PERIODS, searchParams.get('period'), 'month')

  const filters = useMemo(() => {
    const range = periodRange(period)
    return { basis, from: range.from, to: basis === 'deposit' ? addDays(todayKey(), UPCOMING_DAYS) : range.to }
  }, [basis, period])

  const summary = useSettlementSummaryData()
  const list = useSettlementsData(filters)
  const items = list.data?.pages.flatMap((page) => page.items) ?? []

  // 필터는 URL에 둔다: 상세에 갔다가 돌아와도 유지된다. 히스토리를 쌓지 않게 replace.
  const setParam = (key: 'basis' | 'period', value: string) => {
    const next = new URLSearchParams(searchParams)
    next.set(key, value)
    setSearchParams(next, { replace: true })
  }

  return (
    <Page>
      <PageHeader title={t('menu.settlementHistory')} backTo="/settlement" />
      <PageContent>
        {summary.data && summary.data.holds.length > 0 && <HoldBanner holds={summary.data.holds} />}

        {summary.isPending ? (
          <SummarySkeleton />
        ) : summary.error ? (
          <Card padding="none">
            <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
          </Card>
        ) : (
          <SummaryCard summary={summary.data} />
        )}

        <div className="flex flex-col gap-3">
          <ChipGroup<SettlementBasis>
            label={t('settle.history.basis')}
            options={SETTLEMENT_BASES.map((value) => ({ value, label: t(`settle.history.basis.${value}`) }))}
            value={basis}
            onValueChange={(value) => setParam('basis', value)}
          />
          <p className="px-1 text-sm text-muted-foreground">{t(`settle.history.basisHelp.${basis}`)}</p>
          <ChipGroup<Period>
            label={t('settle.history.period')}
            options={PERIODS.map((value) => ({ value, label: t(`settle.history.period.${value}`) }))}
            value={period}
            onValueChange={(value) => setParam('period', value)}
          />
        </div>

        <section aria-labelledby="settlement-list-title" className="flex flex-col gap-2">
          <h2 id="settlement-list-title" className="px-1 text-sm font-medium text-muted-foreground">
            {t('settle.history.listTitle')}
          </h2>
          {list.isPending ? (
            <ListSkeleton rows={6} icon={false} />
          ) : list.error && items.length === 0 ? (
            <Card padding="none">
              <ErrorState error={list.error} onRetry={() => void list.refetch()} />
            </Card>
          ) : items.length === 0 ? (
            <Card padding="none">
              <EmptyState icon={Wallet} title={t('settle.history.empty')} description={t('settle.history.emptyHint')} />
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
                      <ListRow
                        className={WRAP_ROW_CLASS}
                        to={`/settlement/history/${item.id}`}
                        title={formatDayHeading(item.depositDate, locale)}
                        description={fill(t('settle.history.sales'), {
                          range: formatDateRange(item.salesFrom, item.salesTo, locale),
                        })}
                        value={<Amount value={item.amount} />}
                        // 배지는 예외(입금예정·보류)에만 붙인다. 입금완료는 기본 상태라 배지 없이 둔다.
                        valueDescription={
                          item.status === 'paid' ? undefined : <SettlementStatusBadge status={item.status} />
                        }
                      />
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
        </section>
      </PageContent>
    </Page>
  )
}

/** 보류는 목록 맨 위 경고 배너로 올린다. 위험 용어(보류·한도)는 순화하지 않는다(docs/references.md 10절). */
function HoldBanner({ holds }: { holds: SettlementSummary['holds'] }) {
  const t = useT()
  const locale = useLocale()
  return (
    <Notice tone="warning" title={t('settle.hold.bannerTitle')}>
      <ul className="flex flex-col gap-2">
        {holds.map((hold) => (
          <li key={hold.id} className="flex flex-col gap-0.5">
            <span>
              {formatDayHeading(hold.depositDate, locale)} · <Amount value={hold.amount} />
            </span>
            <span>{fill(t('settle.hold.reason'), { reason: t(`settle.hold.${hold.reason}`) })}</span>
            <Link
              to={`/settlement/history/${hold.id}`}
              onClick={(event) => {
                if (!tryAcquireNavigation()) event.preventDefault()
              }}
              className="-my-2 inline-flex min-h-11 w-fit items-center font-semibold text-action-text underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t('settle.hold.viewDetail')}
            </Link>
          </li>
        ))}
      </ul>
    </Notice>
  )
}

/** "다음 입금" 히어로 + 이번 달 입금 합계 + 아직 안 들어온 돈(사장님 앱의 세 숫자 패턴). */
function SummaryCard({ summary }: { summary: SettlementSummary }) {
  const t = useT()
  const locale = useLocale()
  const next = summary.nextDeposit
  const account = next ? accountText(next.account, t('settle.account'), t('settle.accountLabel')) : null

  return (
    <Card>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground">{t('settle.history.next')}</p>
        {next ? (
          <>
            <p className={NOWRAP_AMOUNT_CLASS}>
              <Amount value={next.amount} />
            </p>
            <p className="text-base font-medium">
              {fill(t('settle.history.nextOn'), { date: formatDayHeading(next.date, locale) })}
            </p>
            {account && (
              <p className="text-sm text-muted-foreground">
                <span aria-hidden>{account.text}</span>
                <span className="sr-only">{account.label}</span>
              </p>
            )}
          </>
        ) : (
          <p className="text-lg font-semibold">{t('settle.history.noNext')}</p>
        )}
      </div>
      <div aria-hidden className="h-px bg-separator" />
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-4">
        <div className="flex flex-col gap-0.5">
          <dt className="text-sm text-muted-foreground">
            {fill(t('settle.history.monthTotal'), { month: formatMonth(summary.month, locale) })}
          </dt>
          <dd className="text-lg font-semibold">
            <Amount value={summary.monthTotal} />
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-sm text-muted-foreground">{t('settle.history.unpaid')}</dt>
          <dd className="text-lg font-semibold">
            <Amount value={summary.unpaidTotal} />
          </dd>
        </div>
      </dl>
    </Card>
  )
}

function SummarySkeleton() {
  const t = useT()
  return (
    <div role="status" aria-busy>
      <span className="sr-only">{t('common.loading')}</span>
      <Card>
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-12 w-full" />
      </Card>
    </div>
  )
}
