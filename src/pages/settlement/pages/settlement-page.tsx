import { useState } from 'react'

import { TabMenuList } from '@/entities/menu'
import { useSettlementCalendarData, type SettlementCalendar } from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { addDays, todayKey } from '@/shared/lib/date'
import { formatMonthName, formatYearMonth } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Card, CardGrid, CardTitle } from '@/shared/ui/card'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { addMonthKey, currentMonthKey } from '../lib/settlement-format'
import { DepositFlowCard } from '../ui/deposit-flow-card'
import { MonthCalendar } from '../ui/month-calendar'
import { NextDepositHero } from '../ui/next-deposit-hero'
import { UpcomingDeposits } from '../ui/upcoming-deposits'

/**
 * 정산 탭 첫 화면: 다음 입금(대표 카드) + 이번 달 입금 흐름 + 이어지는 예정 → 이번 달 입금 달력 → 메뉴. 펼친 폴더블은 [대표·흐름 | 달력] 두 칸.
 * 계정 전체 기준이고 메뉴와 따로 조회한다(실패해도 같은 배치에 값만 "-"). 달 넘기기·상태별 목록은 정산 내역 화면이 맡는다.
 */
export function SettlementPage() {
  const t = useT()
  const locale = useLocale()
  const today = todayKey()
  const month = currentMonthKey()
  const [picked, setPicked] = useState(today)

  const calendar = useSettlementCalendarData({ month })
  // 이번 달에 남은 예정이 없고 다음 달 초에 있으면(월말) 그 달만 더 받는다.
  const isScheduled = (day: SettlementCalendar['days'][number]) => day.status === 'scheduled'
  const inMonth = calendar.data?.days.filter(isScheduled)
  const lookAhead = inMonth?.length === 0 && (calendar.data?.scheduledUntil?.slice(0, 7) ?? '') > month
  const following = useSettlementCalendarData(lookAhead ? { month: addMonthKey(month, 1) } : null)
  /** 앞으로의 입금 예정(가까운 날부터). 응답 전 `undefined`. */
  const scheduled = lookAhead ? following.data?.days.filter(isScheduled) : inMonth
  const failed = scheduled === undefined && (calendar.isError || following.isError)
  // 정산은 새벽에 전날 거래까지 만든다(주말·공휴일도). 어제 거래가 아직 없으면 금액·"예정 없음"이 바뀔 값이라 단정하지 않는다(앱 홈과 같은 규칙).
  const salesThrough = calendar.data?.salesThrough
  const preparing = salesThrough !== undefined && salesThrough < addDays(today, -1)
  const days = calendar.data?.days ?? (calendar.isError ? undefined : 'pending')

  return (
    <Page pullToRefresh>
      <PageHeader title={t('tab.settlement')} />
      <PageContent>
        <CardGrid className="gap-y-6">
          <div className="flex min-w-0 flex-col gap-6">
            <NextDepositHero
              day={preparing ? 'preparing' : failed ? 'failed' : scheduled && (scheduled[0] ?? null)}
              salesThrough={salesThrough}
              error={calendar.error ?? following.error}
              updatedAt={calendar.dataUpdatedAt}
              refreshing={calendar.isFetching || following.isFetching}
              onRefresh={() => Promise.all([calendar.refetch(), lookAhead && following.refetch()])}
            />
            <DepositFlowCard
              totals={calendar.data?.totals ?? (calendar.isError ? null : undefined)}
              preparing={preparing}
            />
            <UpcomingDeposits days={preparing ? [] : (scheduled?.slice(1, 4) ?? [])} />
          </div>
          <Card padding="none" className="px-3 pt-6 pb-1">
            <div className="px-3 pb-4">
              <CardTitle>{t('settleHome.calendar', { month: formatMonthName(month, locale) })}</CardTitle>
            </div>
            <MonthCalendar
              month={month}
              today={today}
              focus={picked}
              days={days}
              preparingFrom={preparing ? today : undefined}
              expanded
              onSelect={setPicked}
              onFocusDay={setPicked}
              label={t('settle.cal.gridLabel', { month: formatYearMonth(month, locale) })}
            />
          </Card>
        </CardGrid>
        <TabMenuList tab="settlement" />
      </PageContent>
    </Page>
  )
}
