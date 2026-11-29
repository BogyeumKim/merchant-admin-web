import { useMemo } from 'react'
import { FileText } from 'lucide-react'
import { useSearchParams } from 'react-router'

import { useCashReceiptsData, type CashReceiptSummary } from '@/entities/cash-receipt'
import { useT, type MessageKey } from '@/shared/i18n'
import { groupByDay, PERIOD_PRESETS, periodRange, type PeriodPreset } from '@/shared/lib/date'
import { formatTime } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { ChipGroup } from '@/shared/ui/chip-group'
import { DateGroupHeader } from '@/shared/ui/date-group-header'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'

import { PURPOSE_LABEL, STATUS_BADGE } from '../model/cash-receipt-labels'

const PERIOD_LABEL: Record<PeriodPreset, MessageKey> = {
  today: 'cashReceipt.period.today',
  week: 'cashReceipt.period.week',
  month: 'cashReceipt.period.month',
  threeMonths: 'cashReceipt.period.threeMonths',
}

/** 현금영수증은 카드 거래보다 드물어 기본 1개월로 본다. 직접 선택·최대 기간은 docs/pending-decisions.md 8번. */
const DEFAULT_PERIOD: PeriodPreset = 'month'

const isPeriod = (value: string | null): value is PeriodPreset => PERIOD_PRESETS.some((preset) => preset === value)

/**
 * `/transactions/cash-receipts`: 조회 전용(발행 기능 없음, 사용자 결정). 기간 칩(`?period=`) → 날짜별 묶음 → 무한 스크롤.
 * 식별번호는 서버가 마스킹한 값만 받아 그대로 보여준다.
 */
export function CashReceiptsPage() {
  const t = useT()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawPeriod = searchParams.get('period')
  const period = isPeriod(rawPeriod) ? rawPeriod : DEFAULT_PERIOD
  // 날짜가 바뀌는 자정에도 같은 렌더 안에서는 범위가 고정되게 period로만 다시 계산한다.
  const filters = useMemo(() => periodRange(period), [period])
  const query = useCashReceiptsData(filters)

  const receipts = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data])
  const groups = useMemo(() => groupByDay(receipts, (receipt) => receipt.issuedAt), [receipts])

  return (
    <Page>
      <PageHeader title={t('menu.cashReceiptHistory')} backTo="/transactions" />
      <PageContent>
        {/* 이 문구를 둘지는 docs/pending-decisions.md "현금영수증 PC 안내 문구". */}
        <Notice>{t('cashReceipt.pcOnly')}</Notice>
        <ChipGroup
          label={t('cashReceipt.periodLabel')}
          options={PERIOD_PRESETS.map((value) => ({ value, label: t(PERIOD_LABEL[value]) }))}
          value={period}
          onValueChange={(value) =>
            setSearchParams(
              (previous) => {
                const next = new URLSearchParams(previous)
                next.set('period', value)
                return next
              },
              { replace: true },
            )
          }
        />

        {query.isPending ? (
          <ListSkeleton icon={false} />
        ) : query.isError && receipts.length === 0 ? (
          <Card padding="none">
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </Card>
        ) : receipts.length === 0 ? (
          <Card padding="none" className={cn(query.isPlaceholderData && 'opacity-60')}>
            <EmptyState icon={FileText} title={t('cashReceipt.empty')} description={t('cashReceipt.emptyHint')} />
          </Card>
        ) : (
          <div
            aria-busy={query.isPlaceholderData}
            className={cn(
              'flex flex-col gap-6 transition-opacity motion-reduce:transition-none',
              query.isPlaceholderData && 'opacity-60',
            )}
          >
            {groups.map((group) => (
              <section key={group.dateKey} className="flex flex-col gap-2">
                <DateGroupHeader dateKey={group.dateKey} />
                <Card padding="list">
                  <RowList inset="none">
                    {group.items.map((receipt) => (
                      <li key={receipt.id}>
                        <CashReceiptRow receipt={receipt} />
                      </li>
                    ))}
                  </RowList>
                </Card>
              </section>
            ))}
            <LoadMoreFooter
              hasNextPage={query.hasNextPage}
              isFetchingNextPage={query.isFetchingNextPage}
              isFetchNextPageError={query.isFetchNextPageError}
              onLoadMore={() => void query.fetchNextPage()}
            />
          </div>
        )}
      </PageContent>
    </Page>
  )
}

/**
 * 행: [식별번호(마스킹) / 용도 · 시각]  [금액 / 취소 배지(취소 건만)]. 모든 행이 같은 2줄 구조가 되도록
 * 용도는 배지가 아닌 보조 줄 글자로 둔다(배지는 상태 하나만: 배지가 둘이면 위치가 행마다 달라지고 시선이 흩어진다).
 */
function CashReceiptRow({ receipt }: { receipt: CashReceiptSummary }) {
  const t = useT()
  const locale = useLocale()
  const canceled = receipt.status === 'canceled'
  const status = STATUS_BADGE[receipt.status]

  return (
    <ListRow
      to={`/transactions/cash-receipts/${encodeURIComponent(receipt.id)}`}
      title={<span className="tabular-nums">{receipt.maskedIdentifier}</span>}
      description={
        <span className="tabular-nums">
          {t(PURPOSE_LABEL[receipt.purpose])} · {formatTime(receipt.issuedAt, locale)}
        </span>
      }
      value={<Amount value={receipt.amount} canceled={canceled} />}
      // 상태 배지는 예외 상태(취소)에만 붙인다(거래 목록과 같은 원칙). 발행은 기본 상태라 표시하지 않는다.
      valueDescription={canceled ? <Badge tone={status.tone}>{t(status.label)}</Badge> : undefined}
    />
  )
}
