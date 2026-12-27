import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { InfiniteData, UseInfiniteQueryResult, UseQueryResult } from '@tanstack/react-query'
import { ChevronDown24Regular } from '@fluentui/react-icons/headless/svg/chevron-down'
import { Search24Regular } from '@fluentui/react-icons/headless/svg/search'

import type { CursorPage, ListTotal } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { magnifyingGlassIcon } from '@/shared/ui/color-icons'
import { DayGroupedList } from '@/shared/ui/day-grouped-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { Notice } from '@/shared/ui/notice'
import { MetaLine } from '@/shared/ui/meta-line'
import { BELOW_PAGE_HEADER_CLASS } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { SampleBadge } from '@/shared/ui/sample-badge'
import { SearchField } from '@/shared/ui/search-field'
import { ToolIcon } from '@/shared/ui/tool-icon'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'
import { ListSkeleton, SkeletonInline, SkeletonText } from '@/shared/ui/skeleton'

import { emptyTitle, summaryParts } from '../model/condition-text'
import { FilterSheet } from './filter-sheet'
import type { ListKind } from '../model/list-kind'
import { isSearchTooShort, type SearchLength } from '../model/list-params'
import { changedCount, resetConditions, type ListConditionsState, type ListSearch } from '../model/use-list-conditions'

/** 행을 그릴 때 함께 받는 화면 정보. */
export type RowContext = {
  /** 여러 가맹점을 함께 볼 때만 행에 가맹점 이름을 붙인다(한 가맹점을 골랐거나 1곳 계정이면 뺀다). */
  showMerchant: boolean
}

/** 목록 한 페이지. 합계(`total`)를 페이지에 같이 주는 목록(더미 목록들)과 따로 주는 목록(`totalQuery`)이 있다. */
type ListPage<T> = CursorPage<T> & { total?: ListTotal }

/** 합계를 따로 받는 목록의 합계 조회(`useQuery` 결과). */
type TotalQuery = Pick<
  UseQueryResult<ListTotal>,
  'data' | 'error' | 'isError' | 'isFetching' | 'isPlaceholderData' | 'refetch'
>

type ListBodyProps<T> = {
  kind: ListKind
  state: ListConditionsState
  query: UseInfiniteQueryResult<InfiniteData<ListPage<T>>>
  /**
   * 합계를 목록과 다른 API로 받으면 그 조회(서버 거래내역 `/summary`). 없으면 첫 페이지의 `total`을 쓴다.
   * 합계 카드와 "HH:mm 기준 ↻"가 이 조회도 함께 보고 함께 다시 부른다.
   * `null`이면 지금 조건으로는 합계를 낼 수 없는 목록이라 카드 대신 그 안내와 시각 줄만 둔다.
   */
  totalQuery?: TotalQuery | null
  /** 합계가 아직 바뀔 값이면(정산 준비 중) 값 자리를 "-"로 둔다. */
  totalPreparing?: boolean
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
  onRefresh?: () => unknown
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
  totalQuery,
  totalPreparing = false,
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
  // 검색 줄을 닫으면 그 자리의 [닫기]가 사라져 포커스가 문서 맨 앞으로 떨어진다. 다시 나타나는 🔍로 돌려준다.
  const focusSearchToggle = useRef(false)
  const searching = search.query !== undefined

  const context: RowContext = { showMerchant: selectable && conditions.scope?.level !== 'mid' }
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  // 조건을 바꾸는 동안 이전 값을 흐리게 둔다(목록·합계 어느 쪽이든 아직 이전 조건 값이면).
  const busy = query.isPlaceholderData || (totalQuery?.isPlaceholderData ?? false)
  // 다음 페이지 실패·추가 로딩은 목록 끝(`LoadMoreFooter`)이 따로 알린다: 맨 위 줄은 첫 조회·새로고침만 본다.
  const failed = query.isError && !query.isFetchNextPageError
  // 범위 응답 전(`scopePending`): 목록 틀(조건 줄·합계 카드·안내)은 실제 그대로 두고 값 자리만 자리표시다.
  // 조건 줄은 아는 조건 글자를 자리표시로 칠하고(줄 수가 실제와 같다), 합계·목록은 응답 전 모양이다. 범위에 따라
  // 조건 줄에 가맹점 토큰이 붙을 수 있어 응답 뒤 그 줄만 길어질 수 있다(여러 곳 계정). 따로 만든 자리표시 틀은 두지 않는다.
  const scopePending = state.scopePending
  // 합계 카드와 목록이 같은 상태 하나를 본다(두 곳이 조건을 따로 조합하면 어긋난다).
  const load = firstLoadOf(scopePending, query.data !== undefined, failed)
  // 자리표시를 보다가 온 목록만 옅게 나타난다. 캐시로 바로 그린 목록(뒤로 돌아옴)은 움직이지 않는다.
  const [waited] = useState(load === 'pending')
  // 합계: 응답 전 `undefined`(자리표시), 못 받음 `null`("-"). 새로고침이 실패해도 받은 값은 그대로 둔다.
  const total = load === 'failed' ? null : load === 'pending' ? undefined : readyTotal(query.data?.pages[0], totalQuery)
  const refresh = (
    <RefreshStatus
      updatedAt={query.dataUpdatedAt}
      refreshing={(query.isFetching && !query.isFetchingNextPage) || (totalQuery?.isFetching ?? false)}
      // 합계만 못 받아도 같은 줄이 알린다(합계 카드 값 "-"의 이유와 다시 불러오기가 한 자리).
      failed={(failed ? query.error : null) ?? totalQuery?.error ?? null}
      onRefresh={() => Promise.all([query.refetch(), totalQuery?.refetch(), onRefresh?.()])}
    />
  )
  // 서버가 빈 페이지(또는 짧은 페이지)와 다음 커서를 함께 줄 수 있다: 받은 행이 없어도 다음 커서가 있으면 아직 빈 결과가 아니다.
  // 빈 상태 대신 목록 끝(`LoadMoreFooter`)을 두어 다음 페이지를 이어 부른다(감시점이 보이는 한 계속 부른다).
  const exhausted = !query.hasNextPage

  const reset = () => state.apply(resetConditions(kind, conditions))
  const expand = () => state.apply({ ...conditions, period: { type: 'preset', preset: 'threeMonths' } })
  // 월별 목록은 달을 넘겨 보므로 [3개월로 보기]를 두지 않는다(그 달이 빈 것은 기간을 늘릴 일이 아니다).
  const canExpand =
    conditions.period.type === 'custom' ||
    (conditions.period.type === 'preset' && conditions.period.preset !== 'threeMonths')

  return (
    <div className="@container flex flex-col gap-6">
      {/*
        조회 조건 줄(SOL): 지금 조건을 그대로 보여 주는 요약 라벨 하나 + ∨. 라벨이 줄 전체 폭 버튼이고(44px 이상) 오른쪽에 🔍.
        라벨은 토큰 단위로 줄바꿈한다(큰 글씨에서도 말줄임 없음). ∨와 🔍는 늘 첫 줄 오른쪽에 둔다: 위로 붙이고(items-start)
        한 줄일 때 48px 안에서 가운데로 보이게 위아래 여백을 12로 둔다(글자 줄 24 + 12×2). 여러 줄이면 ∨가 첫 줄 끝에 남는다.
        조건 줄과 검색칸은 스크롤해도 위 바 아래에 붙는다(SOL). 상태 탭이 이미 붙는 목록(`statusInTabs`)은 붙는 줄을 둘로 만들지 않는다.
        폭이 14rem보다 좁으면(아주 큰 글씨) 줄이 여러 줄이 되어 목록을 가리므로 붙이지 않는다.
      */}
      <div
        className={cn(
          '-mt-1 flex flex-col gap-2',
          !kind.statusInTabs && [
            'z-[5] -mx-gutter -mb-2 bg-background px-gutter pb-2 @min-[14rem]:sticky',
            BELOW_PAGE_HEADER_CLASS,
          ],
        )}
      >
        <div className="flex items-start gap-1">
          <button
            type="button"
            // 범위를 모르면 시트의 가맹점 단계를 그릴 수 없어 응답 전에는 열지 않는다.
            onClick={() => {
              if (!scopePending) setOpen(true)
            }}
            aria-haspopup="dialog"
            aria-disabled={scopePending || undefined}
            aria-label={t('txList.filter.summaryLabel', { summary: parts.join(', ') })}
            className="-ml-2 flex min-h-12 min-w-0 flex-1 items-start gap-1 rounded-2xl px-2 py-3 text-left transition-colors outline-none hover:bg-card/60 active:bg-card"
          >
            <MetaLine
              className={cn(
                'min-w-0 text-base font-semibold wrap-anywhere tabular-nums',
                scopePending && 'text-transparent',
              )}
              items={
                scopePending ? parts.map((part, index) => <SkeletonInline key={index}>{part}</SkeletonInline>) : parts
              }
            />
            <ToolIcon icon={ChevronDown24Regular} className="text-muted-foreground" />
          </button>
          {kind.searchPlaceholder && !searchOpen && (
            <Button
              variant="ghost"
              size="icon"
              className="-mr-2 shrink-0"
              aria-label={t('txList.search.open')}
              onClick={() => setSearchOpen(true)}
              ref={(button) => {
                if (button && focusSearchToggle.current) {
                  focusSearchToggle.current = false
                  button.focus()
                }
              }}
            >
              <ToolIcon icon={Search24Regular} />
            </Button>
          )}
        </div>

        {kind.searchPlaceholder && searchOpen && (
          <ListSearchBar
            search={search}
            length={kind.searchLength}
            placeholder={t(kind.searchPlaceholder)}
            onClose={() => {
              search.setText('')
              focusSearchToggle.current = true
              setSearchOpen(false)
            }}
          />
        )}
      </div>

      {/*
        실패해도 배치를 바꾸지 않는다(배너·[다시 시도] 버튼 없음): 합계 카드 값만 "-", 맨 아래 "HH:mm 기준 ↻" 줄이
        "불러오지 못했어요 ↻"가 되고 같은 ↻로 다시 불러온다. 추가 페이지 실패는 목록 끝(`LoadMoreFooter`)이 맡는다.
      */}
      {totalQuery === null ? (
        <div className="flex flex-col px-1 text-sm text-muted-foreground">
          <p>{t('txList.total.unavailable')}</p>
          {refresh}
        </div>
      ) : (
        <TotalCard
          kind={kind}
          total={totalPreparing ? null : total}
          unavailableLabel={totalPreparing ? t('common.notReady') : undefined}
          busy={busy}
          refresh={refresh}
        />
      )}

      {kind.notice && <Notice>{t(kind.notice)}</Notice>}

      {load === 'pending' && <RowsSkeleton icon={kind.inset === 'icon'} />}

      {load === 'failed' && (
        // 목록 틀은 그대로 두고 값 자리만 "-".
        <Card>
          <p className="text-base text-muted-foreground">
            <ValueUnavailable />
          </p>
        </Card>
      )}

      {load === 'ready' && items.length === 0 && !exhausted && (
        <div className="flex flex-col gap-2 pt-2">
          <LoadMoreFooter
            hasNextPage={query.hasNextPage}
            isFetchingNextPage={query.isFetchingNextPage}
            isFetchNextPageError={query.isFetchNextPageError}
            onLoadMore={() => void query.fetchNextPage()}
            skeletonIcon={kind.inset === 'icon'}
          />
        </div>
      )}

      {load === 'ready' && items.length === 0 && exhausted && (
        <Card padding="none" aria-busy={busy} className={cn(busy && 'opacity-60')}>
          {searching ? (
            <EmptyState
              icon={magnifyingGlassIcon}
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
      )}

      {load === 'ready' && items.length > 0 && (
        <div className={waited ? 'animate-pane-enter' : undefined}>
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
                pageCount={query.data?.pages.length ?? 0}
              />
            }
          />
        </div>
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
    </div>
  )
}

/**
 * 검색 줄(🔍를 누르면 조건 줄 아래에 열림): 공용 검색칸(`SearchField`) + [닫기]. 입력을 멈추면 바로 찾고(300ms),
 * 조회 조건(기간·상태 …) 안에서 찾는다. 검색어는 이 화면 메모리에만 두고 주소·로그에 싣지 않는다.
 * [닫기]는 검색어를 지우고 줄을 닫는다.
 */
function ListSearchBar({
  search,
  length,
  placeholder,
  onClose,
}: {
  search: ListSearch
  /** 검색어 길이 규칙. 짧으면 칸 아래 안내가 "N글자 이상 입력해 주세요"로 바뀐다. */
  length: SearchLength | undefined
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
  // 스크린리더는 칸 이름(label)으로 같은 안내를 읽으므로 아래 글자는 숨긴다. 단 너무 짧아 찾지 않는 동안의 안내는
  // 칸 이름에 없는 말이라 읽어 준다(오류가 아니라 안내라 빨강·아이콘 없이 같은 자리 회색 글자).
  const tooShort = length !== undefined && isSearchTooShort(search.text, length)
  return (
    <div ref={ref} className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <SearchField
          value={search.text}
          onValueChange={search.setText}
          maxLength={length?.max}
          label={placeholder}
          placeholder={t('txList.search.open')}
          clearLabel={t('txList.search.clear')}
        />
        <Button variant="ghost" className="shrink-0 px-3" onClick={onClose}>
          {t('common.close')}
        </Button>
      </div>
      {tooShort ? (
        <p aria-live="polite" className="px-4 text-sm text-muted-foreground">
          {t('txList.search.tooShort', { count: length.min })}
        </p>
      ) : (
        <p aria-hidden className="px-4 text-sm text-muted-foreground">
          {placeholder}
        </p>
      )}
    </div>
  )
}

/**
 * 합계 카드(시안 polish): 금액이 주인공(28 굵게), 건수는 그 아래 보통 크기, 계산 기준은 가장 작게.
 * 건수만 두는 목록(`total.type === 'count'`)은 건수를 주인공으로 둔다. 목록 응답 `total`(조건 전체 기준)이다.
 * 첫 로딩·실패도 이 카드 하나다: 글자 줄(라벨·금액·건수·계산 기준·"HH:mm 기준 ↻")은 늘 같고 값 자리만
 * 응답 전 `SkeletonText`(같은 글자 크기·줄 높이), 실패 "-"로 바뀐다. 따로 만든 자리표시 카드는 줄이 빠져 응답 때 목록을 밀었다.
 * 계산 기준(`kind.total.note`, "취소 금액은 빼고 더했어요")은 종류에 따라 늘 둔다(취소 건수로 가리지 않는다): 합계의 계산 방식이라
 * 0건이어도 맞는 말이고, 응답·조건에 따라 줄이 생겼다 사라지면 아래 목록이 밀렸다(거래내역 응답 때 28px, 큰 글씨 48px).
 */
type TotalCardProps = {
  kind: ListKind
  /** 응답 전 `undefined`, 불러오지 못함 `null`. */
  total: ListTotal | null | undefined
  /** 실패가 아닌 "-"를 스크린리더가 읽을 말 */
  unavailableLabel: string | undefined
  busy: boolean
  /** 맨 아래 "HH:mm 기준 ↻" 줄(늘 보인다) */
  refresh: ReactNode
}

function TotalCard({ kind, total, unavailableLabel, busy, refresh }: TotalCardProps) {
  const t = useT()
  const countKey = kind.total.type === 'amount' ? (kind.total.countLabel ?? 'tx.count') : 'tx.count'
  const canceledKey =
    kind.total.type === 'amount' ? (kind.total.canceledLabel ?? 'txList.total.canceledIncluded') : undefined
  const count =
    total === undefined ? (
      <SkeletonText className="w-24" />
    ) : total === null ? (
      <ValueUnavailable label={unavailableLabel} />
    ) : (
      t(countKey, { count: total.count })
    )

  return (
    <Card className={cn('-mt-2 gap-1 transition-opacity motion-reduce:transition-none', busy && 'opacity-60')}>
      {/*
        값 묶음만 알림 영역이다. "HH:mm 기준 ↻" 줄은 자기 알림 영역이 따로 있어 함께 두면 시각이 두 번 읽힌다.
        간격은 카드와 같은 gap-1이라 보이는 배치는 그대로다.
      */}
      <div aria-live="polite" aria-atomic aria-busy={busy || total === undefined} className="flex flex-col gap-1">
        {kind.total.type === 'amount' ? (
          <>
            <TotalLabel sample={kind.sample}>{t(kind.total.label)}</TotalLabel>
            {total === undefined ? (
              <SkeletonText size="3xl" className="w-1/2 leading-tight" />
            ) : total ? (
              <Amount value={total.amount} size="hero" />
            ) : (
              <Amount unavailable label={unavailableLabel} size="hero" />
            )}
            <p className="text-base font-semibold tabular-nums">
              {count}
              {total && total.canceledCount > 0 && canceledKey && (
                <span className="font-normal text-muted-foreground">
                  {' · '}
                  {t(canceledKey, { count: total.canceledCount })}
                </span>
              )}
            </p>
            {kind.total.note && <p className="pt-2 text-xs text-muted-foreground">{t(kind.total.note)}</p>}
          </>
        ) : (
          <>
            <TotalLabel sample={kind.sample}>{t('txList.total.count')}</TotalLabel>
            <p className="text-3xl font-bold tracking-tight tabular-nums">
              {total === undefined ? <SkeletonText size="3xl" className="w-24" /> : count}
            </p>
          </>
        )}
      </div>
      {refresh}
    </Card>
  )
}

function TotalLabel({ sample, children }: { sample: boolean | undefined; children: ReactNode }) {
  return (
    <p className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
      {children}
      {sample && <SampleBadge />}
    </p>
  )
}

/**
 * 목록을 받은 뒤의 합계: 따로 받는 합계면 그 조회 값(응답 전 `undefined`, 못 받음 `null`), 아니면 첫 페이지의 `total`.
 * 다시 받기가 실패해도 받은 값이 있으면 그대로 둔다(목록과 같은 규칙).
 */
function readyTotal(firstPage: { total?: ListTotal } | undefined, totalQuery: TotalQuery | null | undefined) {
  if (!totalQuery) return firstPage?.total
  if (totalQuery.data) return totalQuery.data
  return totalQuery.isError ? null : undefined
}

/**
 * 첫 조회 상태 하나(합계 카드·목록 공용). 범위·첫 응답을 기다리면 `pending`, 받은 목록이 있으면 `ready`
 * (새로고침이 실패해도 받은 목록을 그대로 보인다), 받은 것 없이 실패하면 `failed`.
 */
type FirstLoad = 'pending' | 'failed' | 'ready'

function firstLoadOf(scopePending: boolean, hasData: boolean, failed: boolean): FirstLoad {
  if (scopePending) return 'pending'
  if (hasData) return 'ready'
  return failed ? 'failed' : 'pending'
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
