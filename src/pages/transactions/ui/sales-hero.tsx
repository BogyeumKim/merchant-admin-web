import { lazy, Suspense } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

import { salesChange, useSalesOverviewData } from '@/entities/sales-report'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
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
        {data ? (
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
          onRefresh={() => void query.refetch()}
        />
        <Link
          to="/transactions/sales-report"
          onClick={(event) => {
            if (!tryAcquireNavigation()) event.preventDefault()
          }}
          className="-my-2.5 inline-flex min-h-11 items-center gap-0.5 rounded-md text-sm font-semibold outline-none"
        >
          {t('txHero.report')}
          <ToolIcon icon={ChevronRight} size="sm" />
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

function ChartUnavailable() {
  return (
    <div className="flex h-[calc(7rem+20px)] items-center justify-center">
      <ValueUnavailable />
    </div>
  )
}

/** 추이 그림과 같은 높이: 읽기 줄(1.5rem) + 그림(4.5rem) + 요일 줄(1rem) + 사이 여백(20px). */
function ChartPlaceholder() {
  return (
    <div aria-hidden className="flex flex-col gap-3">
      <div className="flex h-[1.5rem] items-center">
        <SkeletonText size="sm" className="w-32" />
      </div>
      <Skeleton className="mb-2 h-[5.5rem]" />
    </div>
  )
}
