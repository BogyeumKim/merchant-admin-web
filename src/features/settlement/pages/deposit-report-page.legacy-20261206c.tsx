// 2026-12-06 차트 화면(월별 입금 추이)으로 바꾸기 전 입금 리포트(달별 일 목록). 비교용으로만 남기고 어디서도 import하지 않는다.
import type { ReactNode } from 'react'
import { CalendarClock } from 'lucide-react'

import {
  DEPOSIT_REPORT_KINDS,
  useDepositReportData,
  type DepositReport,
  type DepositReportKind,
} from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { formatDayHeading, formatMonthLabel } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton, Skeleton } from '@/shared/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

import { addMonthKey, currentMonthKey } from '../lib/settlement-format'
import { useRememberedPeriod } from '../model/period-store'
import { LINE_TABS_LIST_CLASS, LINE_TABS_TRIGGER_CLASS } from '../ui/line-tabs.legacy-20261207'
import { MonthStepper } from '../ui/month-stepper'

/** 지난 12개월까지 거슬러 볼 수 있다. 앞으로 올 달은 보지 않는다(이번 달의 남은 예정은 이번 달 [입금 예정] 탭). */
const MONTHS_BACK = 12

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
  const query = useDepositReportData({ month, kind })
  const { data, isPending, isPlaceholderData } = query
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
          <TabsList variant="line" aria-label={t('settle.report.kind')} className={LINE_TABS_LIST_CLASS}>
            {DEPOSIT_REPORT_KINDS.map((value) => (
              <TabsTrigger key={value} value={value} className={LINE_TABS_TRIGGER_CLASS}>
                {t(`settle.report.kind.${value}`)}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={kind} className="flex flex-col gap-6 text-base">
            {isPending ? (
              <ReportSkeleton />
            ) : (
              <div
                aria-busy={isPlaceholderData}
                className={cn('flex flex-col gap-6 transition-opacity', isPlaceholderData && 'opacity-60')}
              >
                {/* 실패해도 같은 배치: 합계는 "-", 목록 자리는 "-" 줄, 합계 카드 줄만 "불러오지 못했어요 ↻". */}
                <ReportBody
                  kind={kind}
                  report={data}
                  monthLabel={monthLabel}
                  refresh={
                    <RefreshStatus
                      updatedAt={query.dataUpdatedAt}
                      refreshing={query.isFetching}
                      failed={query.isError}
                      onRefresh={() => void query.refetch()}
                      className="pt-1"
                    />
                  }
                />
              </div>
            )}
          </TabsContent>
        </Tabs>

        <Notice>{t('settle.bankNotice')}</Notice>
      </PageContent>
    </Page>
  )
}

type ReportBodyProps = {
  kind: DepositReportKind
  /** 못 불러왔으면 없음: 값 자리만 "-"로 채운다. */
  report: DepositReport | undefined
  monthLabel: string
  /** 합계 카드 맨 아래 "13:07 기준 ↻" */
  refresh: ReactNode
}

function ReportBody({ kind, report, monthLabel, refresh }: ReportBodyProps) {
  const t = useT()
  const locale = useLocale()
  return (
    <>
      <Card aria-live="polite" aria-atomic className="gap-1">
        <p className="text-sm font-medium text-muted-foreground">{t(`settle.report.total.${kind}`)}</p>
        {report ? <Amount value={report.total} size="hero" /> : <Amount unavailable size="hero" />}
        {report && (
          <p className="text-sm text-muted-foreground">{t('settle.report.days', { count: report.days.length })}</p>
        )}
        {refresh}
      </Card>

      {!report ? (
        <ValueUnavailableRows />
      ) : report.days.length === 0 ? (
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
