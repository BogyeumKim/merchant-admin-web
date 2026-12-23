import { useState } from 'react'

import type { ScopeFilter } from '@/entities/merchant'
import { RANKING_PERIODS, useMerchantRankingData, type RankingPeriod } from '@/entities/sales-report'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Amount } from '@/shared/ui/amount'
import { Section } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { buildingStoreIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

const SKELETON_ROWS = [1, 2, 3]

/**
 * 가맹점 매출 순위(오늘 / 이번 달, 상위 10곳). 여러 가맹점을 볼 때만 둔다(부르는 쪽이 정한다).
 * 리포트의 주·월 기간과 따로 움직여 묶음 안에 자기 기간 칩을 둔다. 누를 수 없는 줄이라 이름을 끝까지 보인다.
 */
export function MerchantRanking({ scope }: { scope: ScopeFilter | undefined }) {
  const t = useT()
  const [period, setPeriod] = useState<RankingPeriod>('today')
  const query = useMerchantRankingData({ period, scope })
  const { data } = query

  return (
    <Section title={t('report.ranking.title')} padding="none">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 pt-4">
        <ChipGroup<RankingPeriod>
          label={t('report.ranking.period')}
          options={RANKING_PERIODS.map((value) => ({ value, label: t(`report.ranking.${value}`) }))}
          value={period}
          onValueChange={setPeriod}
        />
        <RefreshStatus
          updatedAt={query.dataUpdatedAt}
          refreshing={query.isFetching}
          failed={query.error}
          onRefresh={() => void query.refetch()}
        />
      </div>
      {data ? (
        data.items.length === 0 ? (
          <EmptyState icon={buildingStoreIcon} title={t(`report.ranking.empty.${period}`)} />
        ) : (
          <div
            aria-busy={query.isPlaceholderData}
            className={cn('transition-opacity', query.isPlaceholderData && 'opacity-60')}
          >
            <RowList className="py-2" inset="none">
              {data.items.map((item) => (
                <li key={item.merchantId}>
                  <ListRow
                    leading={<Rank value={item.rank} />}
                    title={item.merchantName ?? item.merchantId}
                    description={
                      <MetaLine
                        items={[
                          t('tx.history.approvedCount', { count: item.approvedCount }),
                          item.canceledCount > 0 && t('tx.history.canceledCount', { count: item.canceledCount }),
                        ]}
                      />
                    }
                    value={<Amount value={item.netSales} />}
                  />
                </li>
              ))}
            </RowList>
          </div>
        )
      ) : query.isError ? (
        <ValueUnavailableRows />
      ) : (
        <div aria-hidden>
          <RowList className="py-2" inset="none">
            {SKELETON_ROWS.map((rank) => (
              <li key={rank}>
                <ListRow
                  leading={<Rank value={rank} />}
                  title={<SkeletonText className="w-32 max-w-full" />}
                  description={<SkeletonText size="sm" className="w-20" />}
                  value={<SkeletonText className="w-24" />}
                />
              </li>
            ))}
          </RowList>
        </div>
      )}
    </Section>
  )
}

/** 순위 숫자. 10위까지 폭이 같게 글자 폭 기준으로 둔다. */
function Rank({ value }: { value: number }) {
  return <span className="min-w-[1.5rem] shrink-0 text-center text-lg font-bold tabular-nums">{value}</span>
}
