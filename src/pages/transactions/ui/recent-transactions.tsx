import { ChevronRight24Regular } from '@fluentui/react-icons/headless/svg/chevron-right'
import { Link } from 'react-router'

import { useMerchantScope } from '@/entities/merchant'
import { useTransactionsData } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { periodRange } from '@/shared/lib/date'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Card } from '@/shared/ui/card'
import { receiptIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { RowList } from '@/shared/ui/list-row'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { ToolIcon } from '@/shared/ui/tool-icon'
import { ValueUnavailableRows } from '@/shared/ui/value-unavailable'

import { TransactionRow } from './transaction-row'

const ROWS = 5

/**
 * 거래 탭 첫 화면의 최근 거래 5건(계정 전체). 거래내역 화면의 처음 조건(최근 7일·전체·최신순)과 같은 조회라
 * 받은 목록을 그 화면이 그대로 이어 쓴다. 실패해도 메뉴는 그대로이고 이 카드만 다시 불러온다.
 */
export function RecentTransactions() {
  const t = useT()
  const { scope } = useMerchantScope()
  const query = useTransactionsData({ ...periodRange('week'), statuses: [], sort: 'latest' })
  const items = query.data?.pages.flatMap((page) => page.items).slice(0, ROWS)

  return (
    <section aria-labelledby="recent-transactions" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-2 px-1">
        <h2 id="recent-transactions" className="text-sm font-medium text-muted-foreground">
          {t('txRecent.title')}
        </h2>
        <Link
          to="/transactions/history"
          aria-label={t('txRecent.allLabel')}
          onClick={(event) => {
            if (!tryAcquireNavigation()) event.preventDefault()
          }}
          className="-my-3 inline-flex min-h-11 items-center gap-0.5 rounded-md text-sm font-semibold transition-transform outline-none active:scale-[0.97] motion-reduce:active:scale-100"
        >
          {t('txRecent.all')}
          <ToolIcon icon={ChevronRight24Regular} size="sm" />
        </Link>
      </div>
      {items === undefined && !query.isError ? (
        <ListSkeleton rows={ROWS} icon={false} />
      ) : items === undefined ? (
        <>
          <ValueUnavailableRows rows={ROWS} />
          <RefreshStatus
            updatedAt={0}
            refreshing={query.isFetching}
            failed
            onRefresh={() => query.refetch()}
            className="px-1"
          />
        </>
      ) : items.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={receiptIcon}
            title={t('txList.empty.title', {
              period: t('txList.period.summary.week'),
              subject: t('tx.history.emptySubject'),
            })}
          />
        </Card>
      ) : (
        <Card padding="list">
          <RowList inset="none">
            {items.map((tx) => (
              <li key={tx.transactionId}>
                <TransactionRow tx={tx} showMerchant={scope?.selectable ?? false} showDate />
              </li>
            ))}
          </RowList>
        </Card>
      )}
    </section>
  )
}
