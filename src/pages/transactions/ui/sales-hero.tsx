import { lazy, Suspense, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight24Regular } from '@fluentui/react-icons/headless/svg/chevron-right'
import { Link } from 'react-router'

import { salesChange, useSalesOverviewData } from '@/entities/sales-report'
import { TRANSACTION_QUERY_KEYS } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { addDays, todayKey } from '@/shared/lib/date'
import { formatWeekday } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useHideAmounts, useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { HeroCard } from '@/shared/ui/hero-card'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { Skeleton, SkeletonText } from '@/shared/ui/skeleton'
import { ToolIcon } from '@/shared/ui/tool-icon'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { ChangeLine } from './change-line'

// 차트 라이브러리는 이 카드가 그려진 뒤에 받는다: 메뉴가 먼저 보이고, 그림 자리는 같은 높이로 비워 둔다.
// 그림을 못 받아도(연결 끊김) 화면 전체가 오류로 바뀌지 않게 값 자리 "-"로 끝낸다.
const SalesHeroChart = lazy(() => import('./sales-hero-chart').catch(() => ({ default: ChartUnavailable })))

/**
 * 거래 탭 대표 카드: 이번 달 매출(계정 전체) + 지난달 같은 기간 대비 + 최근 7일 추이 + 오늘 승인·취소 건수.
 * 오늘 매출은 앱 홈이 먼저 말하므로 여기는 이번 달이 주인공이다. 메뉴와 따로 조회한다: 실패해도 같은 배치에 값만 "-"이고 메뉴는 그대로 쓴다.
 * 넓으면 숫자와 추이가 나란히, 좁으면 위아래로 놓인다(카드 자기 폭).
 */
export function SalesHero() {
  const t = useT()
  const hidden = useHideAmounts()
  const queryClient = useQueryClient()
  const query = useSalesOverviewData()
  const { data } = query

  return (
    <HeroCard className="flex-row flex-wrap items-start gap-x-10 gap-y-5">
      <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
        <p className="text-sm font-medium">{t('txHero.title')}</p>
        {data ? (
          <Amount size="hero" value={data.monthSales} />
        ) : query.isError ? (
          <Amount size="hero" unavailable />
        ) : (
          <SkeletonText size="3xl" className="w-3/5 leading-tight" />
        )}
        {data ? (
          <ChangeLine
            change={salesChange({ total: data.monthSales, previous: { total: data.lastMonthSalesToDate } })}
            basis={t('report.compareWith.month.partial')}
          />
        ) : query.isError ? (
          <p className="text-sm">
            <ValueUnavailable />
          </p>
        ) : (
          <SkeletonText size="sm" className="w-4/5" />
        )}
        <dl className="mt-3 flex flex-wrap gap-2 text-sm tabular-nums">
          <Stat label={t('txHero.todayApproved')} value={data?.approvalCount} failed={query.isError} />
          <Stat label={t('txHero.todayCanceled')} value={data?.cancellationCount} failed={query.isError} />
        </dl>
      </div>

      <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-2">
        <p className="text-sm font-medium">{t('report.recent.title')}</p>
        {/* 금액 숨김이면 0인지도 알리지 않는다: 막대를 모두 같은 높이로 그리는 차트를 그대로 둔다. */}
        {data && !hidden && data.weeklySales.every((day) => day.amount === 0) ? (
          <ChartFrame
            plot={
              <p className="flex h-full items-center justify-center text-center text-sm">{t('txHero.noRecentSales')}</p>
            }
          />
        ) : data ? (
          <Suspense fallback={<ChartPlaceholder />}>
            <SalesHeroChart days={data.weeklySales} />
          </Suspense>
        ) : query.isError ? (
          <ChartUnavailable />
        ) : (
          <ChartPlaceholder />
        )}
      </div>

      <div className="flex basis-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <RefreshStatus
          updatedAt={query.dataUpdatedAt}
          refreshing={query.isFetching}
          failed={query.isError}
          // 이 화면의 시각 줄은 여기 하나다: 아래 최근 거래도 함께 새로 받아 시각이 화면 전체에 맞게 한다.
          onRefresh={() =>
            Promise.all([query.refetch(), queryClient.invalidateQueries({ queryKey: TRANSACTION_QUERY_KEYS.list })])
          }
        />
        <Link
          to="/transactions/sales-report?period=month"
          onClick={(event) => {
            if (!tryAcquireNavigation()) event.preventDefault()
          }}
          className="-my-2.5 inline-flex min-h-11 items-center gap-0.5 rounded-md text-sm font-semibold transition-transform outline-none active:scale-[0.97] motion-reduce:active:scale-100"
        >
          {t('txHero.report')}
          <ToolIcon icon={ChevronRight24Regular} size="sm" />
        </Link>
      </div>
    </HeroCard>
  )
}

function Stat({ label, value, failed }: { label: string; value: number | undefined; failed: boolean }) {
  const t = useT()
  return (
    <div className="flex items-baseline gap-1.5 rounded-full bg-muted px-3 py-1">
      <dt>{label}</dt>
      <dd className="font-bold">
        {value !== undefined ? (
          t('tx.count', { count: value })
        ) : failed ? (
          <ValueUnavailable />
        ) : (
          <SkeletonText size="sm" className="w-8" />
        )}
      </dd>
    </div>
  )
}

/** 그림이 없을 때도(응답 전·실패·7일 모두 0) 요일 줄과 바닥선은 남긴다. 줄 높이는 `PlotFrame`의 작은 추이와 같다. */
function ChartFrame({ readout, plot }: { readout?: ReactNode; plot?: ReactNode }) {
  const locale = useLocale()
  const today = todayKey()
  return (
    <div className="flex flex-col gap-3">
      <div className="min-h-6 text-sm">{readout}</div>
      <div className="flex flex-col gap-2">
        <div className="h-[4.5rem] border-b border-separator">{plot}</div>
        <div aria-hidden className="grid grid-cols-7 text-center text-xs leading-tight text-muted-foreground">
          {Array.from({ length: 7 }, (_, index) => (
            <span key={index}>{formatWeekday(addDays(today, index - 6), locale, 'narrow')}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

const ChartUnavailable = () => <ChartFrame readout={<ValueUnavailable />} />

const ChartPlaceholder = () => (
  <ChartFrame readout={<SkeletonText size="sm" className="w-32" />} plot={<Skeleton className="h-full" />} />
)
