import { useState, type ReactNode } from 'react'
import type { FluentIcon } from '@fluentui/react-icons/headless'
import { ArrowTrending24Regular } from '@fluentui/react-icons/headless/svg/arrow-trending'
import { ArrowTrendingDown24Regular } from '@fluentui/react-icons/headless/svg/arrow-trending-down'
import { EqualCircle24Regular } from '@fluentui/react-icons/headless/svg/equal-circle'

import { toScopeFilter, useMerchantScope } from '@/entities/merchant'
import { dataBarVerticalAscendingIcon } from '@/shared/ui/color-icons'
import { ScopePicker } from '@/widgets/scoped-list'
import {
  DEPOSIT_TREND_MONTHS,
  useDepositTrendData,
  useSettlementCalendarData,
  type DepositTrend,
  type DepositTrendMonths,
} from '@/entities/settlement'
import { Message, useT } from '@/shared/i18n'
import { formatMonthLabel, formatMonthName, formatYearMonth } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount, Percent } from '@/shared/ui/amount'
import { Card, CardGrid } from '@/shared/ui/card'
import { BarChart, ChartCard, useAmountFormat } from '@/shared/ui/chart'
import { ChipGroup } from '@/shared/ui/chip-group'
import { EmptyState } from '@/shared/ui/empty-state'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { SampleBadge } from '@/shared/ui/sample-badge'
import { SkeletonText } from '@/shared/ui/skeleton'

import { currentMonthKey } from '../lib/settlement-format'
import { DepositFlowCard } from '../ui/deposit-flow-card'

/**
 * `/settlement/deposit-report`: 입금 리포트(월별 입금 추이, 사용자 결정 2026-12-06).
 * [범위] → [6개월 | 12개월] → 격자(합계 카드: 지난 N개월 합계·월 평균·지난달 증감 + "HH:mm 기준 ↻" / 월별 입금 막대) → 기준 안내.
 * 매출 리포트와 같은 차트 틀(`ChartCard` + `BarChart`, `--chart-*`, 표 보기, 금액 숨김)이고 요약 문장이 주인공이다.
 * 끝난 달(지난달까지)만 담는다(달 중간 합계를 끝난 달과 나란히 두면 줄어든 것처럼 보인다). 이번 달은 정산 내역이 맡는다.
 * 기간은 화면 상태(주소에 두지 않음), 범위는 목록과 같은 메모리 store(`ScopePicker`).
 */
export function DepositReportPage() {
  const t = useT()
  const [months, setMonths] = useState<DepositTrendMonths>(6)
  const { scope } = useMerchantScope()
  const filter = toScopeFilter(scope?.selected ?? null)
  const query = useDepositTrendData({ months, scope: filter })
  const flow = useSettlementCalendarData({ month: currentMonthKey(), scope: filter })
  const refresh = (
    <RefreshStatus
      updatedAt={query.dataUpdatedAt}
      refreshing={query.isFetching}
      failed={query.isError}
      onRefresh={() => void query.refetch()}
    />
  )

  return (
    <Page>
      <PageHeader title={t('menu.depositReport')} backTo="/settlement" />
      <PageContent>
        <div className="flex flex-col gap-3">
          <ScopePicker />
          <ChipGroup<`${DepositTrendMonths}`>
            label={t('settle.trend.range')}
            options={DEPOSIT_TREND_MONTHS.map((count) => ({
              value: `${count}`,
              label: t('settle.trend.months', { count }),
            }))}
            value={`${months}`}
            onValueChange={(value) => setMonths(value === '12' ? 12 : 6)}
          />
        </div>

        {/* 로딩·오류 때도 격자를 둔다(격자가 빠지면 넓은 화면에서 `Page` 폭 상한이 바뀌어 내용 폭이 튄다). */}
        {query.data ? (
          <TrendBody trend={query.data} busy={query.isPlaceholderData} refresh={refresh} />
        ) : (
          <CardGrid>
            {query.isError ? (
              <Card className="col-span-full gap-1">
                <p className="text-sm font-medium text-muted-foreground">
                  {t('settle.trend.total', { count: months })}
                </p>
                <Amount unavailable size="hero" />
                {refresh}
              </Card>
            ) : (
              // 합계 카드와 같은 글자 줄(이름 sm → hero 금액 → 월평균 base → 증감 sm → "HH:mm 기준 ↻").
              // 맨 아래 줄은 ↻ 버튼(44, 위아래 -10)이 줄을 24로 받친다.
              <Card role="status" className="col-span-full gap-1">
                <span className="sr-only">{t('common.loading')}</span>
                <SkeletonText size="sm" className="w-24" />
                <SkeletonText size="3xl" className="w-1/2 leading-tight" />
                <SkeletonText className="w-32" />
                <SkeletonText size="sm" className="w-3/5" />
                <div className="flex min-h-6 items-center">
                  <SkeletonText size="sm" className="w-28" />
                </div>
              </Card>
            )}
          </CardGrid>
        )}

        {/* 월별 자료에는 구성 값이 없어, 이번 달 구성은 정산 내역과 같은 달력 자료의 상태별 합계로 보인다. */}
        <DepositFlowCard totals={flow.data?.totals ?? (flow.isError ? null : undefined)} />

        <Notice>{t('settle.trend.basis')}</Notice>
      </PageContent>
    </Page>
  )
}

type TrendBodyProps = {
  trend: DepositTrend
  busy: boolean
  /** 합계 카드 맨 아래 "HH:mm 기준 ↻" */
  refresh: ReactNode
}

function TrendBody({ trend, busy, refresh }: TrendBodyProps) {
  const t = useT()
  const count = trend.months.length
  const { summary } = trend

  return (
    <CardGrid aria-busy={busy} className={cn('transition-opacity motion-reduce:transition-none', busy && 'opacity-60')}>
      <Card className="col-span-full gap-1">
        {/* 값 묶음만 알림 영역이다("HH:mm 기준 ↻" 줄은 자기 알림 영역이 있어 함께 두면 두 번 읽힌다). 간격은 카드와 같은 gap-1. */}
        <div aria-live="polite" aria-atomic className="flex flex-col gap-1">
          <p className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
            {t('settle.trend.total', { count })}
            <SampleBadge />
          </p>
          <Amount size="hero" value={summary.totalAmount} />
          <p className="text-base font-semibold tabular-nums">
            <Message k="settle.trend.average" vars={{ amount: <Amount value={summary.averageAmount} /> }} />
          </p>
          <ChangeLine changeAmount={summary.previousChangeAmount} changeRate={summary.previousChangeRate} />
        </div>
        {refresh}
      </Card>

      {summary.totalAmount > 0 ? (
        // 기간이 바뀌면 고른 막대(읽기 줄)를 처음으로 되돌린다.
        <MonthlyChart key={count} trend={trend} />
      ) : (
        <Card padding="none" className="col-span-full">
          <EmptyState icon={dataBarVerticalAscendingIcon} title={t('settle.trend.empty', { count })} />
        </Card>
      )}
    </CardGrid>
  )
}

type ChangeType = 'up' | 'down' | 'same' | 'noPrevious'

const CHANGE_ICON: Record<ChangeType, FluentIcon | null> = {
  up: ArrowTrending24Regular,
  down: ArrowTrendingDown24Regular,
  same: EqualCircle24Regular,
  noPrevious: null,
}

/**
 * 지난달 증감 한 줄(매출 리포트와 같은 모양): [아이콘] "지난달 입금이 그 전 달보다 12.3% 늘었어요".
 * 방향은 아이콘 모양과 글자로 알리고 색은 쓰지 않는다(빨강 = 상승 관습과 앱의 빨강 = 오류·주 버튼이 엇갈린다).
 * 그 전 달이 0원이면 비율이 없다(`changeRate` 없음).
 */
function ChangeLine({ changeAmount, changeRate }: { changeAmount: number; changeRate: number | undefined }) {
  const t = useT()
  const type: ChangeType =
    changeRate === undefined ? 'noPrevious' : changeAmount > 0 ? 'up' : changeAmount < 0 ? 'down' : 'same'
  const Icon = CHANGE_ICON[type]

  return (
    <p className="flex items-start gap-1.5 text-sm tabular-nums">
      {/* 아이콘(16px)은 글자를 따라 커지지 않아 첫 줄 높이(`1lh`)로 가운데를 맞춘다(100%면 2, 옛 WebView도 2). */}
      {Icon && <Icon className="mt-0.5 size-4 shrink-0 supports-[height:1lh]:mt-[calc((1lh-16px)/2)]" aria-hidden />}
      <span className="min-w-0 text-muted-foreground">
        {(type === 'up' || type === 'down') && changeRate !== undefined ? (
          <Message
            k={`settle.trend.change.${type}`}
            vars={{
              percent: (
                <span className="font-semibold text-foreground">
                  <Percent value={Math.abs(changeRate)} />
                </span>
              ),
            }}
          />
        ) : (
          t(`settle.trend.change.${type === 'same' ? 'same' : 'noPrevious'}`)
        )}
      </span>
    </p>
  )
}

/**
 * 월별 입금 막대(한 계열). 가장 많이 들어온 달 막대만 진하게, 요약 문장이 그 달을 먼저 말한다.
 * 12개월이면 좁은 칸에서 눈금 글자를 두 달마다(넉넉하면 매달) 둔다. 정확한 값은 읽기 줄·표 보기가 맡는다.
 */
function MonthlyChart({ trend }: { trend: DepositTrend }) {
  const t = useT()
  const locale = useLocale()
  const format = useAmountFormat()
  const thisMonth = currentMonthKey()
  const amounts = trend.months.map((entry) => entry.depositAmount)
  const peak = amounts.indexOf(Math.max(...amounts))
  const peakMonth = trend.months[peak]?.month
  const count = trend.months.length

  return (
    <ChartCard
      className="col-span-full"
      title={t('settle.trend.chartTitle')}
      takeaway={peakMonth && t('settle.trend.peak', { count, month: formatMonthLabel(peakMonth, locale, thisMonth) })}
      table={{
        columns: [t('settle.trend.monthColumn'), t('settle.trend.amountColumn'), t('settle.trend.countColumn')],
        rows: trend.months.map((entry) => ({
          key: entry.month,
          cells: [
            formatYearMonth(entry.month, locale),
            format.value(entry.depositAmount),
            t('settle.count', { count: entry.depositCount }),
          ],
        })),
      }}
    >
      <BarChart
        data={trend.months.map((entry) => ({
          key: entry.month,
          tick: formatMonthName(entry.month, locale, 'short'),
          label: formatYearMonth(entry.month, locale),
          value: entry.depositAmount,
        }))}
        highlightIndex={Math.max(0, peak)}
        format={format}
        // 넉넉하면(보통 글씨) 달마다, 좁으면(큰 글씨) 12개월은 3달·6개월은 2달마다: "10월"이 칸보다 넓어 겹치지 않게.
        tickStep={count > 6 ? { every: 3, roomyEvery: 1 } : { every: 2, roomyEvery: 1 }}
      />
    </ChartCard>
  )
}
