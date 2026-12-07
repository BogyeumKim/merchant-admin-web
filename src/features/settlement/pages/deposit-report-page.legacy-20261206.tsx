// 2026-12-06 레퍼런스(토스·SOL·당근) 다듬기 전 화면. 비교용으로만 남기고 어디서도 import하지 않는다.
import { CalendarClock } from 'lucide-react'
import { useSearchParams } from 'react-router'

import { DEPOSIT_REPORT_KINDS, useDepositReportData, type DepositReportKind } from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { formatDayHeading, formatYearMonth } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state.legacy-20261207'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'

import { addMonthKey, currentMonthKey } from '../lib/settlement-format'
import { PeriodStepper } from '@/shared/ui/period-stepper'

/** 지난 12개월까지 거슬러 볼 수 있고, 앞으로는 다음 달까지만(입금 예정은 며칠 앞까지만 정해진다). */
const MONTHS_BACK = 12
const MONTHS_AHEAD = 1
const MONTH_PATTERN = /^\d{4}-\d{2}$/

/**
 * `/settlement/deposit-report`: 월별 입금. [이전 달] 월 [다음 달] → [예정 | 완료] → 월 합계 → 일별 행.
 * 달력 보기는 WebView에서 터치 영역이 작아 기본을 리스트로 둔다(달력 추가 여부는 docs/pending-decisions.md).
 */
export function DepositReportPage() {
  const t = useT()
  const locale = useLocale()
  const [searchParams, setSearchParams] = useSearchParams()

  const thisMonth = currentMonthKey()
  const minMonth = addMonthKey(thisMonth, -MONTHS_BACK)
  const maxMonth = addMonthKey(thisMonth, MONTHS_AHEAD)
  const rawMonth = searchParams.get('month')
  const month =
    rawMonth && MONTH_PATTERN.test(rawMonth) && rawMonth >= minMonth && rawMonth <= maxMonth ? rawMonth : thisMonth
  const kind = DEPOSIT_REPORT_KINDS.find((value) => value === searchParams.get('kind')) ?? 'scheduled'

  const { data, error, isPending, isPlaceholderData, refetch } = useDepositReportData({ month, kind })

  const setParam = (key: 'month' | 'kind', value: string) => {
    const next = new URLSearchParams(searchParams)
    next.set(key, value)
    setSearchParams(next, { replace: true })
  }

  return (
    <Page>
      <PageHeader title={t('menu.depositReport')} backTo="/settlement" />
      <PageContent>
        <div className="flex flex-col gap-3">
          <PeriodStepper
            label={formatYearMonth(month, locale)}
            prevLabel={t('settle.report.prevMonth')}
            nextLabel={t('settle.report.nextMonth')}
            canPrev={month > minMonth}
            canNext={month < maxMonth}
            onPrev={() => setParam('month', addMonthKey(month, -1))}
            onNext={() => setParam('month', addMonthKey(month, 1))}
          />
          <ChipGroup<DepositReportKind>
            label={t('settle.report.kind')}
            options={DEPOSIT_REPORT_KINDS.map((value) => ({ value, label: t(`settle.report.kind.${value}`) }))}
            value={kind}
            onValueChange={(value) => setParam('kind', value)}
          />
        </div>

        {isPending ? (
          <ListSkeleton rows={5} icon={false} />
        ) : error ? (
          <Card padding="none">
            <ErrorState error={error} onRetry={() => void refetch()} />
          </Card>
        ) : (
          <div
            aria-busy={isPlaceholderData}
            className={cn('flex flex-col gap-6 transition-opacity', isPlaceholderData && 'opacity-60')}
          >
            <Card>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-muted-foreground">{t(`settle.report.total.${data.kind}`)}</p>
                <Amount size="hero" value={data.total} />
                <p className="text-sm text-muted-foreground">{t('settle.report.days', { count: data.days.length })}</p>
              </div>
            </Card>

            {data.days.length === 0 ? (
              <Card padding="none">
                <EmptyState icon={CalendarClock} title={t(`settle.report.empty.${data.kind}`)} />
              </Card>
            ) : (
              <Card padding="list">
                <RowList inset="none">
                  {data.days.map((day) => (
                    <li key={day.date}>
                      <ListRow
                        to={day.settlementId ? `/settlement/history/${day.settlementId}` : undefined}
                        title={formatDayHeading(day.date, locale)}
                        badge={day.held ? <Badge tone="danger">{t('settle.status.held')}</Badge> : undefined}
                        description={t('settle.count', { count: day.transactionCount })}
                        value={<Amount value={day.amount} />}
                      />
                    </li>
                  ))}
                </RowList>
              </Card>
            )}
          </div>
        )}

        <Notice>{t('settle.bankNotice')}</Notice>
      </PageContent>
    </Page>
  )
}
