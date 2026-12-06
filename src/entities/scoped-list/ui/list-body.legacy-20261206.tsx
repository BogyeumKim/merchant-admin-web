import { useState, type ReactNode } from 'react'
import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query'
import { SlidersHorizontal } from 'lucide-react'

import type { CursorPageWithTotal, ListTotal } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { formatNumber } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { DayGroupedList } from '@/shared/ui/day-grouped-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state.legacy-20261207'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { Notice } from '@/shared/ui/notice'
import { MetaLine } from '@/shared/ui/meta-line'
import { ListSkeleton, Skeleton } from '@/shared/ui/skeleton'

import { summaryParts } from '../model/condition-text'
import { FilterSheet } from './filter-sheet.legacy-20261206'
import type { ListKind } from '../model/list-kind'
import { changedCount, defaultConditions, type ListConditionsState } from '../model/use-list-conditions'

/** 행을 그릴 때 함께 받는 화면 정보. */
export type RowContext = {
  /** 여러 가맹점을 함께 볼 때만 행에 가맹점 이름을 붙인다(한 가맹점을 골랐거나 1곳 계정이면 뺀다). */
  showMerchant: boolean
}

type ListBodyProps<T> = {
  kind: ListKind
  state: ListConditionsState
  query: UseInfiniteQueryResult<InfiniteData<CursorPageWithTotal<T>>>
  /** 묶음 기준 시각(ISO). 서버 정렬(최신순)과 같은 값. */
  getTime: (item: T) => string
  getKey: (item: T) => string
  renderRow: (item: T, context: RowContext) => ReactNode
  /** 조건을 바꾸지 않았는데 비었을 때의 행동(예: 결제 요청 보내기). 없으면 [3개월로 보기]. */
  emptyAction?: ReactNode
}

/**
 * 목록 화면 틀(거래 탭: 거래내역·실패·취소 요청·발송 내역·현금영수증, 정산 탭: 정산내역·선지급 내역 공통). 종류별 차이는 `ListKind` 표 값으로만 받는다.
 * [요약 한 줄 = 전체 폭 버튼 + 오른쪽 [필터 N]] → [합계 카드] → (안내) → [날짜별 묶음 목록 + 하단 무한 스크롤].
 * 요약 줄을 누르면 필터 시트 하나가 열린다(가맹점 → 기간 → 상태 → 결제수단 → 금액, [초기화][적용]).
 * 상태: 첫 로딩 스켈레톤 / 전체 오류(재시도) / 빈 결과 / 조건 변경 중(이전 목록 흐리게) / 추가 로딩·오류·끝(`LoadMoreFooter`).
 */
export function ListBody<T>({ kind, state, query, getTime, getKey, renderRow, emptyAction }: ListBodyProps<T>) {
  const t = useT()
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const { conditions, merchantScope } = state
  const selectable = merchantScope?.selectable ?? false

  const parts = summaryParts(t, locale, kind, conditions, selectable)
  const changed = changedCount(kind, conditions, selectable)
  const summaryLabel = [
    t('txList.filter.summaryLabel', { summary: parts.join(', ') }),
    changed > 0 ? t('txList.filter.changedCount', { count: formatNumber(changed, locale) }) : null,
  ]
    .filter(Boolean)
    .join(', ')

  const context: RowContext = { showMerchant: selectable && conditions.scope?.level !== 'mid' }
  const firstPage = query.data?.pages[0]
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  const busy = query.isPlaceholderData

  const reset = () => state.apply(defaultConditions(kind))
  const expand = () => state.apply({ ...conditions, period: { type: 'preset', preset: 'threeMonths' } })
  const isThreeMonths = conditions.period.type === 'preset' && conditions.period.preset === 'threeMonths'

  return (
    <>
      {/*
        조회 조건 줄: 카드가 아닌 바탕 위 한 줄(아래 합계 카드와 위계를 나눔). 줄 전체가 버튼 하나(44px 이상).
        요약 글자 칸은 최소 10rem: 큰 글씨에서 좁은 칸에 한 단어씩 꺾이지 않고 [필터]가 다음 줄 오른쪽으로 내려간다.
      */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={summaryLabel}
        className="-mx-1 flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl py-1 pr-1 pl-2 text-left transition-colors outline-none hover:bg-card/60 active:bg-card"
      >
        <MetaLine className="min-w-0 flex-[1_1_10rem] text-base font-semibold break-words tabular-nums" items={parts} />
        <span className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-card px-4 text-sm font-semibold shadow-[0_1px_2px_rgb(25_30_40/0.08)]">
          <SlidersHorizontal className="size-4" aria-hidden />
          {t('txList.filter.button')}
          {changed > 0 && (
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-xs text-card tabular-nums">
              {formatNumber(changed, locale)}
            </span>
          )}
        </span>
      </button>

      {firstPage ? (
        <TotalCard kind={kind} total={firstPage.total} busy={busy} />
      ) : (
        !query.error && <TotalSkeleton amount={kind.total.type === 'amount'} />
      )}

      {kind.notice && <Notice>{t(kind.notice)}</Notice>}

      {!query.data ? (
        query.error ? (
          <Card padding="none">
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </Card>
        ) : (
          <ListSkeleton rows={6} icon={kind.inset === 'icon'} />
        )
      ) : items.length === 0 ? (
        <Card padding="none" aria-busy={busy} className={cn(busy && 'opacity-60')}>
          <EmptyState
            icon={kind.emptyIcon}
            title={t(kind.empty)}
            description={changed > 0 ? t('txList.empty.filtered') : undefined}
            action={
              changed > 0 ? (
                <Button variant="tonal" onClick={reset}>
                  {t('txList.empty.reset')}
                </Button>
              ) : (
                (emptyAction ??
                (!isThreeMonths && (
                  <Button variant="tonal" onClick={expand}>
                    {t('txList.empty.expand')}
                  </Button>
                )))
              )
            }
          />
        </Card>
      ) : (
        <DayGroupedList
          items={items}
          getTime={getTime}
          getKey={getKey}
          renderRow={(item) => renderRow(item, context)}
          inset={kind.inset}
          busy={busy}
          footer={
            <LoadMoreFooter
              hasNextPage={query.hasNextPage}
              isFetchingNextPage={query.isFetchingNextPage}
              isFetchNextPageError={query.isFetchNextPageError}
              onLoadMore={() => void query.fetchNextPage()}
              endLabel={kind.endLabel && t(kind.endLabel)}
              skeletonIcon={kind.inset === 'icon'}
            />
          }
        />
      )}

      <FilterSheet
        open={open}
        onOpenChange={setOpen}
        kind={kind}
        applied={conditions}
        merchantScope={merchantScope}
        onApply={(next) => {
          state.apply(next)
          setOpen(false)
        }}
      />
    </>
  )
}

/**
 * 합계 카드(시안 polish): 금액이 주인공(28 굵게), 건수는 그 아래 보통 크기, 계산 기준은 가장 작게.
 * 건수만 두는 목록(`total.type === 'count'`)은 건수를 주인공으로 둔다. 목록 응답 `total`(조건 전체 기준)이다.
 */
function TotalCard({ kind, total, busy }: { kind: ListKind; total: ListTotal; busy: boolean }) {
  const t = useT()
  const locale = useLocale()
  const count = t('tx.count', { count: total.count })

  return (
    <Card
      aria-live="polite"
      aria-atomic
      aria-busy={busy}
      className={cn('-mt-2 gap-1 transition-opacity motion-reduce:transition-none', busy && 'opacity-60')}
    >
      {kind.total.type === 'amount' ? (
        <>
          <p className="text-sm font-medium text-muted-foreground">{t(kind.total.label)}</p>
          <Amount value={total.amount} size="hero" />
          <p className="text-base font-semibold tabular-nums">
            {count}
            {total.canceledCount > 0 && (
              <span className="font-normal text-muted-foreground">
                {' · '}
                {t('txList.total.canceledIncluded', { count: formatNumber(total.canceledCount, locale) })}
              </span>
            )}
          </p>
          {total.canceledCount > 0 && (
            <p className="pt-2 text-xs text-muted-foreground">{t('txList.total.canceledNote')}</p>
          )}
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-muted-foreground">{t('txList.total.count')}</p>
          <p className="text-3xl font-bold tracking-tight tabular-nums">{count}</p>
        </>
      )}
    </Card>
  )
}

/** 합계 첫 로딩: 카드 모양 그대로(데이터가 와도 자리가 흔들리지 않게). */
function TotalSkeleton({ amount }: { amount: boolean }) {
  return (
    <Card aria-hidden className="-mt-2 gap-3">
      <Skeleton className="h-4 w-16" />
      <Skeleton className="h-8 w-1/2" />
      {amount && <Skeleton className="h-5 w-24" />}
    </Card>
  )
}
