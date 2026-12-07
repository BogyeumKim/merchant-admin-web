import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query'
import { ChevronDown, Search } from 'lucide-react'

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
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { Notice } from '@/shared/ui/notice'
import { MetaLine } from '@/shared/ui/meta-line'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { SearchField } from '@/shared/ui/search-field'
import { ToolIcon } from '@/shared/ui/tool-icon'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'
import { ListSkeleton, SkeletonText } from '@/shared/ui/skeleton'

import { emptyTitle, summaryParts } from '../model/condition-text'
import { FilterSheet } from './filter-sheet'
import type { ListKind } from '../model/list-kind'
import { changedCount, resetConditions, type ListConditionsState, type ListSearch } from '../model/use-list-conditions'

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
  /**
   * 날짜 묶음 머리 오른쪽 요약(그날 합계). 정산 내역 월별 보기만 넘긴다(달력 응답의 그날 금액). 없으면 날짜만.
   */
  daySummary?: (dateKey: string) => ReactNode
  /** "HH:mm 기준 ↻"를 누르면 목록과 함께 다시 부를 것(예: 정산 내역 위 달력). 같은 시각 줄 하나로 화면 전체를 새로 고친다. */
  onRefresh?: () => void
}

/**
 * 목록 화면 틀(거래 탭: 거래내역·실패·취소 요청·발송 내역·현금영수증, 정산 탭: 정산내역·선지급 내역 공통). 종류별 차이는 `ListKind` 표 값으로만 받는다.
 * [조회 조건 줄 = 요약 라벨 "최근 7일 · 전체 · 최신순 ∨" + 오른쪽 🔍(검색이 있는 종류)] → (검색칸) → [합계 카드] → (안내)
 * → [날짜별 묶음 목록 + 하단 무한 스크롤]. 라벨을 누르면 필터 시트 하나에 모든 조건이 있다(SOL 조회 조건 시트).
 * 상태: 첫 로딩 스켈레톤 / 첫 조회 실패(배치 그대로 값만 "-", 합계 카드의 "HH:mm 기준 ↻" 줄이 "불러오지 못했어요") / 빈 결과(기간·조건 이름을 넣은 한 줄) / 조건 변경 중(이전 목록 흐리게) /
 * 추가 로딩·오류·끝(`LoadMoreFooter`).
 */
export function ListBody<T>({
  kind,
  state,
  query,
  getTime,
  getKey,
  renderRow,
  emptyAction,
  daySummary,
  onRefresh,
}: ListBodyProps<T>) {
  const t = useT()
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const { conditions, merchantScope } = state
  const selectable = merchantScope?.selectable ?? false

  const parts = summaryParts(t, locale, kind, conditions, selectable)
  const changed = changedCount(kind, conditions, selectable)
  const { search } = state
  // 검색칸은 🔍로 열고 [닫기]로 닫는다. 닫으면 검색어도 지운다(검색은 이 화면 메모리에만 있다).
  const [searchOpen, setSearchOpen] = useState(false)
  const searching = search.query !== undefined

  // 범위 응답 전에는 요약 줄에 가맹점 토큰이 들어갈지 몰라 줄 수(높이)를 맞출 수 없다.
  // 그동안은 조건 줄·합계·목록을 통째로 자리표시로 두고 응답과 함께 바꾼다(늦게 붙은 토큰이 아래를 밀지 않게).
  if (state.scopePending) return <ListBodySkeleton kind={kind} />

  const context: RowContext = { showMerchant: selectable && conditions.scope?.level !== 'mid' }
  const firstPage = query.data?.pages[0]
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  const busy = query.isPlaceholderData
  // 다음 페이지 실패·추가 로딩은 목록 끝(`LoadMoreFooter`)이 따로 알린다: 맨 위 줄은 첫 조회·새로고침만 본다.
  const failed = query.isError && !query.isFetchNextPageError
  const refresh = (
    <RefreshStatus
      updatedAt={query.dataUpdatedAt}
      refreshing={query.isFetching && !query.isFetchingNextPage}
      failed={failed}
      onRefresh={() => {
        void query.refetch()
        onRefresh?.()
      }}
    />
  )

  const reset = () => state.apply(resetConditions(kind, conditions))
  const expand = () => state.apply({ ...conditions, period: { type: 'preset', preset: 'threeMonths' } })
  // 월별 목록은 달을 넘겨 보므로 [3개월로 보기]를 두지 않는다(그 달이 빈 것은 기간을 늘릴 일이 아니다).
  const canExpand =
    conditions.period.type === 'custom' ||
    (conditions.period.type === 'preset' && conditions.period.preset !== 'threeMonths')

  return (
    <>
      {/*
        조회 조건 줄(SOL): 지금 조건을 그대로 보여 주는 요약 라벨 하나 + ∨. 라벨이 줄 전체 폭 버튼이고(44px 이상) 오른쪽에 🔍.
        라벨은 토큰 단위로 줄바꿈한다(큰 글씨에서도 말줄임 없음). ∨와 🔍는 늘 첫 줄 오른쪽에 둔다: 위로 붙이고(items-start)
        한 줄일 때 48px 안에서 가운데로 보이게 위아래 여백을 12로 둔다(글자 줄 24 + 12×2). 여러 줄이면 ∨가 첫 줄 끝에 남는다.
      */}
      <div className="-mt-1 flex items-start gap-1">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-label={t('txList.filter.summaryLabel', { summary: parts.join(', ') })}
          className="-ml-2 flex min-h-12 min-w-0 flex-1 items-start gap-1 rounded-2xl px-2 py-3 text-left transition-colors outline-none hover:bg-card/60 active:bg-card"
        >
          <MetaLine className="min-w-0 text-base font-semibold break-words tabular-nums" items={parts} />
          <ToolIcon icon={ChevronDown} className="text-muted-foreground" />
        </button>
        {kind.searchPlaceholder && !searchOpen && (
          <Button
            variant="ghost"
            size="icon"
            className="-mr-2 shrink-0"
            aria-label={t('txList.search.open')}
            onClick={() => setSearchOpen(true)}
          >
            <ToolIcon icon={Search} />
          </Button>
        )}
      </div>

      {kind.searchPlaceholder && searchOpen && (
        <ListSearchBar
          search={search}
          placeholder={t(kind.searchPlaceholder)}
          onClose={() => {
            search.setText('')
            setSearchOpen(false)
          }}
        />
      )}

      {/*
        실패해도 배치를 바꾸지 않는다(배너·[다시 시도] 버튼 없음): 합계 카드 값만 "-", 맨 아래 "HH:mm 기준 ↻" 줄이
        "불러오지 못했어요 ↻"가 되고 같은 ↻로 다시 불러온다. 추가 페이지 실패는 목록 끝(`LoadMoreFooter`)이 맡는다.
      */}
      {firstPage || failed ? (
        <TotalCard kind={kind} total={firstPage?.total ?? null} busy={busy} refresh={refresh} />
      ) : (
        <TotalSkeleton amount={kind.total.type === 'amount'} />
      )}

      {kind.notice && <Notice>{t(kind.notice)}</Notice>}

      {!query.data ? (
        failed ? (
          // 목록 틀은 그대로 두고 값 자리만 "-".
          <Card>
            <p className="text-base text-muted-foreground">
              <ValueUnavailable />
            </p>
          </Card>
        ) : (
          <RowsSkeleton icon={kind.inset === 'icon'} />
        )
      ) : items.length === 0 ? (
        <Card padding="none" aria-busy={busy} className={cn(busy && 'opacity-60')}>
          {searching ? (
            <EmptyState
              icon={Search}
              title={t('txList.empty.search', { query: search.query ?? '' })}
              description={t('txList.empty.searchScope', { conditions: parts.join(', ') })}
              action={
                <Button variant="tonal" onClick={() => search.setText('')}>
                  {t('txList.search.clear')}
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={kind.emptyIcon}
              title={emptyTitle(t, locale, kind, conditions)}
              description={changed > 0 ? t('txList.empty.filtered') : undefined}
              action={
                changed > 0 ? (
                  <Button variant="tonal" onClick={reset}>
                    {t('txList.empty.reset')}
                  </Button>
                ) : (
                  (emptyAction ??
                  (canExpand && (
                    <Button variant="tonal" onClick={expand}>
                      {t('txList.empty.expand')}
                    </Button>
                  )))
                )
              }
            />
          )}
        </Card>
      ) : (
        <DayGroupedList
          items={items}
          getTime={getTime}
          getKey={getKey}
          renderRow={(item) => renderRow(item, context)}
          daySummary={daySummary}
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
              pageCount={query.data.pages.length}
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
 * 검색 줄(🔍를 누르면 조건 줄 아래에 열림): 공용 검색칸(`SearchField`) + [닫기]. 입력을 멈추면 바로 찾고(300ms),
 * 조회 조건(기간·상태 …) 안에서 찾는다. 검색어는 이 화면 메모리에만 두고 주소·로그에 싣지 않는다.
 * [닫기]는 검색어를 지우고 줄을 닫는다.
 */
function ListSearchBar({
  search,
  placeholder,
  onClose,
}: {
  search: ListSearch
  placeholder: string
  onClose: () => void
}) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  // 사용자가 🔍를 눌러 연 줄이라 바로 칠 수 있게 입력칸에 포커스를 둔다(공용 검색칸은 자동 포커스를 하지 않는다).
  useEffect(() => {
    ref.current?.querySelector('input')?.focus()
  }, [])
  // 찾을 수 있는 값("가맹점명, 승인번호, 카드 끝 4자리")은 칸 아래 글자로 둔다: 칸 안 자리 글자는 줄바꿈할 수 없어
  // 360px 폰에서도 "카드 끝 4지"처럼 잘렸다(큰 글씨·영어는 더). 칸 안에는 짧은 "검색"만 둔다.
  // 스크린리더는 칸 이름(label)으로 같은 안내를 읽으므로 아래 글자는 숨긴다.
  return (
    <div ref={ref} className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <SearchField
          value={search.text}
          onValueChange={search.setText}
          label={placeholder}
          placeholder={t('txList.search.open')}
          clearLabel={t('txList.search.clear')}
        />
        <Button variant="ghost" className="shrink-0 px-3" onClick={onClose}>
          {t('common.close')}
        </Button>
      </div>
      <p aria-hidden className="px-4 text-sm text-muted-foreground">
        {placeholder}
      </p>
    </div>
  )
}

/**
 * 합계 카드(시안 polish): 금액이 주인공(28 굵게), 건수는 그 아래 보통 크기, 계산 기준은 가장 작게.
 * 건수만 두는 목록(`total.type === 'count'`)은 건수를 주인공으로 둔다. 목록 응답 `total`(조건 전체 기준)이다.
 */
type TotalCardProps = {
  kind: ListKind
  total: ListTotal | null
  busy: boolean
  /** 맨 아래 "HH:mm 기준 ↻" 줄(늘 보인다) */
  refresh: ReactNode
}

function TotalCard({ kind, total, busy, refresh }: TotalCardProps) {
  const t = useT()
  const locale = useLocale()
  // 불러오지 못했으면(null) 같은 카드 모양에 값 자리만 "-"로 둔다.
  const count = total ? t('tx.count', { count: total.count }) : <ValueUnavailable />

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
          {total ? <Amount value={total.amount} size="hero" /> : <Amount unavailable size="hero" />}
          <p className="text-base font-semibold tabular-nums">
            {count}
            {total && total.canceledCount > 0 && (
              <span className="font-normal text-muted-foreground">
                {' · '}
                {t('txList.total.canceledIncluded', { count: formatNumber(total.canceledCount, locale) })}
              </span>
            )}
          </p>
          {total && total.canceledCount > 0 && (
            <p className="pt-2 text-xs text-muted-foreground">{t('txList.total.canceledNote')}</p>
          )}
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-muted-foreground">{t('txList.total.count')}</p>
          <p className="text-3xl font-bold tracking-tight tabular-nums">{count}</p>
        </>
      )}
      {refresh}
    </Card>
  )
}

/**
 * 합계 첫 로딩: `TotalCard`의 글자 줄(이름 sm → hero 금액 → 건수 base, 큰 글씨면 sm → "HH:mm 기준 ↻")을 같은 크기의
 * `SkeletonText`로 둔다(데이터가 와도 자리가 흔들리지 않게). 맨 아래 줄은 ↻ 버튼(44, 위아래 -10)이 줄을 24로 받친다.
 */
/** 범위 응답 전 목록 틀 전체: 조건 줄(48px 버튼 자리) + 합계 + 목록. 실제 배치와 같은 여백을 쓴다. */
function ListBodySkeleton({ kind }: { kind: ListKind }) {
  const t = useT()
  return (
    <>
      <div aria-hidden className="-mt-1 flex min-h-12 items-start py-3">
        <SkeletonText className="w-48 font-semibold" />
      </div>
      <TotalSkeleton amount={kind.total.type === 'amount'} />
      {kind.notice && <Notice>{t(kind.notice)}</Notice>}
      <RowsSkeleton icon={kind.inset === 'icon'} />
    </>
  )
}

/** 실제 목록처럼 날짜 머리 한 줄 + 행 카드(데이터가 와도 자리가 흔들리지 않게). */
function RowsSkeleton({ icon }: { icon: boolean }) {
  return (
    <div className="flex flex-col gap-2 pt-2">
      <SkeletonText size="sm" className="mx-1 w-32" />
      <ListSkeleton rows={6} icon={icon} />
    </div>
  )
}

function TotalSkeleton({ amount }: { amount: boolean }) {
  return (
    <Card aria-hidden className="-mt-2 gap-1">
      <SkeletonText size="sm" className="w-16" />
      {amount ? (
        <>
          <SkeletonText size="3xl" className="w-1/2 leading-tight" />
          <SkeletonText className="w-24" />
        </>
      ) : (
        <SkeletonText size="3xl" className="w-24" />
      )}
      <div className="flex min-h-6 items-center">
        <SkeletonText size="sm" className="w-28" />
      </div>
    </Card>
  )
}
