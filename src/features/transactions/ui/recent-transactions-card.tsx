import { useMemo } from 'react'

import { useRecentTransactionsData } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { periodRange } from '@/shared/lib/date'
import { Section } from '@/shared/ui/card'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Skeleton } from '@/shared/ui/skeleton'

import { TransactionRow } from './transaction-row'

/** 첫 화면에 보이는 최근 거래 수(references 15-5: 3~5건). */
const RECENT_COUNT = 5

/**
 * 거래 탭 첫 화면 "최근 거래" 5건 + [전체 거래내역 보기]. 거래내역 목록 API의 첫 페이지(size 5)를 쓴다.
 * 기간은 거래내역 칩의 가장 긴 범위(3개월)다. 행 구성은 거래내역 목록과 같다(`TransactionRow`).
 */
export function RecentTransactionsCard({
  merchantId,
  showMerchant,
}: {
  merchantId: string | undefined
  /** 그룹 계정에서 전체 가맹점을 볼 때만 행에 가맹점명을 붙인다. */
  showMerchant: boolean
}) {
  const t = useT()
  const range = useMemo(() => periodRange('threeMonths'), [])
  const { data, error, refetch } = useRecentTransactionsData({ ...range, merchantId }, RECENT_COUNT)
  const historyPath = merchantId
    ? `/transactions/history?merchant=${encodeURIComponent(merchantId)}`
    : '/transactions/history'

  const body = () => {
    if (!data) {
      if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
      return (
        <div role="status" aria-busy>
          <span className="sr-only">{t('common.loading')}</span>
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="flex min-h-18 items-center gap-4 px-6 py-4">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-3 w-2/5" />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      )
    }
    if (data.items.length === 0) {
      return <p className="px-6 py-6 text-center text-base text-muted-foreground">{t('tx.recent.empty')}</p>
    }
    return (
      <RowList>
        {data.items.map((tx) => (
          <li key={tx.id}>
            <TransactionRow tx={tx} showMerchant={showMerchant} />
          </li>
        ))}
      </RowList>
    )
  }

  return (
    <Section title={t('tx.recent.title')} padding="list">
      {body()}
      {/* 목록과 "전체 보기" 사이 선은 카드 좌우 여백까지 그린다(아이콘 없는 행). */}
      <div className="mx-6 h-px bg-separator" aria-hidden />
      <ListRow
        to={historyPath}
        title={<span className="text-action-text">{t('tx.recent.viewAll')}</span>}
        className="min-h-14"
      />
    </Section>
  )
}
