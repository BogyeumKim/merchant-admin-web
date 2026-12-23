import { useInterestFreeEventsData, type InterestFreeEvent } from '@/entities/support'
import { useT } from '@/shared/i18n'
import { todayKey } from '@/shared/lib/date'
import { formatDate, formatMonthDay, formatWon } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Card } from '@/shared/ui/card'
import { creditCardIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { StatusMark } from '@/shared/ui/status-mark'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

import { monthRanges } from '../lib/month-ranges'

/** `/menu/interest-free`: 지금 하거나 곧 시작할 카드사 무이자 할부. 한 줄에 모든 값이 있어 상세가 없다. */
export function InterestFreePage() {
  const t = useT()
  const query = useInterestFreeEventsData()

  return (
    <Page>
      <PageHeader title={t('menu.interestFree')} backTo="/menu" />
      <PageContent>
        <Notice>{t('interestFree.notice')}</Notice>
        {query.isPending ? (
          <ListSkeleton />
        ) : query.isError ? (
          // 못 불러와도 목록 자리는 그대로: 위 상태 줄 + 줄 모양에 "-"(오류 화면으로 바꾸지 않는다).
          <>
            <RefreshStatus
              className="-mb-2 px-1"
              updatedAt={query.dataUpdatedAt}
              refreshing={query.isFetching}
              failed={query.error}
              onRefresh={() => void query.refetch()}
            />
            <ValueUnavailableRows />
          </>
        ) : query.data.items.length === 0 ? (
          <Card padding="none">
            <EmptyState icon={creditCardIcon} title={t('interestFree.empty')} />
          </Card>
        ) : (
          <Card padding="list">
            <RowList>
              {query.data.items.map((event) => (
                <li key={event.id}>
                  <EventRow event={event} />
                </li>
              ))}
            </RowList>
          </Card>
        )}
      </PageContent>
    </Page>
  )
}

function EventRow({ event }: { event: InterestFreeEvent }) {
  const t = useT()
  const locale = useLocale()
  const today = todayKey()
  // 행사는 대개 달 단위라 요일을 빼고, 다른 해일 때만 연도를 붙인다.
  const day = (key: string) => (key.slice(0, 4) === today.slice(0, 4) ? formatMonthDay : formatDate)(key, locale)
  const from = day(event.from)
  return (
    <ListRow
      icon={creditCardIcon}
      title={event.issuerName}
      description={
        event.to ? t('interestFree.period', { from, to: day(event.to) }) : t('interestFree.openPeriod', { from })
      }
      caption={
        event.minAmount ? t('interestFree.minAmount', { amount: formatWon(event.minAmount, locale) }) : undefined
      }
      value={t('interestFree.months', { months: monthRanges(event.months) })}
      valueDescription={event.from > today ? <StatusMark label={t('interestFree.upcoming')} /> : undefined}
    />
  )
}
