import { CalendarClock } from 'lucide-react'

import { DEPOSIT_REPORT_KINDS, useDepositReportData, type DepositReport } from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { formatDayHeading } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton, Skeleton } from '@/shared/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'

import { addMonthKey, currentMonthKey, formatMonthLabel } from '../lib/settlement-format'
import { useRememberedPeriod } from '../model/period-store'
import { MonthStepper } from '../ui/month-stepper'

/** 지난 12개월까지 거슬러 볼 수 있다. 앞으로 올 달은 보지 않는다(이번 달의 남은 예정은 이번 달 [입금 예정] 탭). */
const MONTHS_BACK = 12

/**
 * 탭(shadcn Tabs line)을 토스 소비 화면 탭처럼: 글자 탭 + 아래 밑줄, 큰 글씨에서 늘어나게 높이를 풀고 44px 이상.
 * 받은 원본(tabs.tsx)은 고치지 않고 사용처 className으로 덮는다.
 */
const TABS_LIST_CLASS = 'w-full gap-0 border-b border-separator p-0 group-data-horizontal/tabs:h-auto'
const TABS_TRIGGER_CLASS = 'min-h-11 flex-1 px-2 py-2 text-base whitespace-normal data-active:font-semibold'

/**
 * `/settlement/deposit-report`: "◀ 12월 ▶" → [입금 예정 | 입금 완료] 탭 → 탭 기준 달 합계 → 일별 줄.
 * 탭이 둘인 까닭: 같은 달이라도 들어올 돈(예정)과 들어온 돈(완료)은 쓰임이 달라 합계를 따로 본다(탭마다 합계가 바뀐다).
 * 달·탭은 화면 상태(`useRememberedPeriod`, URL에 두지 않음).
 */
export function DepositReportPage() {
  const t = useT()
  const locale = useLocale()
  const thisMonth = currentMonthKey()
  const [view, setView] = useRememberedPeriod('depositReport', () => ({ month: thisMonth, kind: 'scheduled' }))
  const { month, kind } = view
  const { data, error, isPending, isPlaceholderData, refetch } = useDepositReportData({ month, kind })
  const monthLabel = formatMonthLabel(month, locale, thisMonth)

  return (
    <Page>
      <PageHeader title={t('menu.depositReport')} backTo="/settlement" />
      <PageContent>
        <MonthStepper
          month={month}
          minMonth={addMonthKey(thisMonth, -MONTHS_BACK)}
          currentMonth={thisMonth}
          onChange={(next) => setView({ month: next, kind })}
        />

        <Tabs
          value={kind}
          onValueChange={(next) => {
            const found = DEPOSIT_REPORT_KINDS.find((value) => value === next)
            if (found) setView({ month, kind: found })
          }}
          className="gap-6"
        >
          <TabsList variant="line" aria-label={t('settle.report.kind')} className={TABS_LIST_CLASS}>
            {DEPOSIT_REPORT_KINDS.map((value) => (
              <TabsTrigger key={value} value={value} className={TABS_TRIGGER_CLASS}>
                {t(`settle.report.kind.${value}`)}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={kind} className="flex flex-col gap-6 text-base">
            {isPending ? (
              <ReportSkeleton />
            ) : error ? (
              <Card padding="none">
                <ErrorState error={error} onRetry={() => void refetch()} />
              </Card>
            ) : (
              <div
                aria-busy={isPlaceholderData}
                className={cn('flex flex-col gap-6 transition-opacity', isPlaceholderData && 'opacity-60')}
              >
                <ReportBody report={data} monthLabel={monthLabel} />
              </div>
            )}
          </TabsContent>
        </Tabs>

        <Notice>{t('settle.bankNotice')}</Notice>
      </PageContent>
    </Page>
  )
}

function ReportBody({ report, monthLabel }: { report: DepositReport; monthLabel: string }) {
  const t = useT()
  const locale = useLocale()
  return (
    <>
      <Card aria-live="polite" aria-atomic className="gap-1">
        <p className="text-sm font-medium text-muted-foreground">{t(`settle.report.total.${report.kind}`)}</p>
        <Amount size="hero" value={report.total} />
        <p className="text-sm text-muted-foreground">{t('settle.report.days', { count: report.days.length })}</p>
      </Card>

      {report.days.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={CalendarClock}
            title={t(`settle.report.emptyMonth.${report.kind}`, { month: monthLabel })}
          />
        </Card>
      ) : (
        <Card padding="list">
          <RowList inset="none">
            {report.days.map((day) => (
              <li key={day.date}>
                <ListRow
                  to={day.settlementId ? `/settlement/history/${day.settlementId}` : undefined}
                  title={formatDayHeading(day.date, locale)}
                  description={t('settle.count', { count: day.transactionCount })}
                  value={<Amount value={day.amount} />}
                  // 보류가 섞인 날만 배지로 올린다(예정·완료는 탭 이름이 이미 알려 준다).
                  valueDescription={day.held ? <Badge tone="danger">{t('settle.status.held')}</Badge> : undefined}
                />
              </li>
            ))}
          </RowList>
        </Card>
      )}
    </>
  )
}

/** 첫 로딩: 합계 카드 + 일별 줄 모양 그대로. */
function ReportSkeleton() {
  return (
    <>
      <Card aria-hidden className="gap-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-16" />
      </Card>
      <ListSkeleton rows={5} icon={false} />
    </>
  )
}
