import { useState } from 'react'
import { ChevronDown24Regular } from '@fluentui/react-icons/headless/svg/chevron-down'
import { Search24Regular } from '@fluentui/react-icons/headless/svg/search'

import { periodRange, PERIOD_PRESETS, toDateKey, type PeriodPreset } from '@/shared/lib/date'
import { formatDateTimeLabel, formatTime } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import {
  BottomSheetContent,
  BottomSheetHeader,
  SHEET_BODY_CLASS,
  SHEET_FOOTER_CLASS,
  SHEET_TOGGLE_ITEM_CLASS,
} from '@/shared/ui/bottom-sheet'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { magnifyingGlassIcon } from '@/shared/ui/color-icons'
import { ChipGroup } from '@/shared/ui/chip-group'
import { DayGroupedList } from '@/shared/ui/day-grouped-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { PageContent, PageHeader } from '@/shared/ui/page'
import { SearchField } from '@/shared/ui/search-field'
import { Sheet, SheetDescription, SheetFooter } from '@/shared/ui/sheet'
import { StatusMark } from '@/shared/ui/status-mark'
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group'
import { ToolIcon } from '@/shared/ui/tool-icon'

import type { Scenario } from '../scenarios'
import type { ScopeData } from '../scope'

/*
 * 거래내역 필터 시안(새 서버 계약). 결제 한 건 = 한 줄, 상태는 지금 상태(완료·취소·부분취소), 줄은 마지막 상태 시각 순.
 * 조건: 기간 + 기간 기준(결제·취소일 | 결제일) + 상태 여러 개 + 결제 유형 하나 + 검색 한 칸(번호 앞부분·상품명, 2글자 이상).
 * 금액 범위·신용/체크는 이번 계약에서 빠졌다. A/B는 "기간 기준"을 어디에 두는지와 상태 "전체" 칩 유무만 다르다.
 */

type Variant = 'a' | 'b'
type DateType = 'payOrCancel' | 'pay'
type Status = 'completed' | 'canceled' | 'partiallyCanceled'
type PayType = 'terminal' | 'keyin' | 'online' | 'recurring' | 'easy'

const VARIANT_OPTIONS = [
  { value: 'a', label: 'A: 시트 안 기간 기준' },
  { value: 'b', label: 'B: 목록 위 기간 기준' },
] as const

const VARIANT_NOTE: Record<Variant, string> = {
  a: '기간 기준은 필터 시트의 기간 묶음 맨 위 두 칸. 상태는 여러 개 고르고, 아무것도 안 고르면 전체예요(전체 칩 없음).',
  b: '기간 기준은 목록 위 작은 버튼(작은 시트). 상태는 여러 개 고르고, "전체" 칩이 나머지를 지워요.',
}

const DATE_TYPE_LABEL: Record<DateType, string> = { payOrCancel: '결제·취소일', pay: '결제일' }
const DATE_TYPE_HELP: Record<DateType, string> = {
  payOrCancel: '이 기간에 결제나 취소가 있었던 결제를 보여 줘요',
  pay: '이 기간에 결제한 건만 보여 줘요',
}
const DATE_TYPES: readonly DateType[] = ['payOrCancel', 'pay']
const DEFAULT_DATE_TYPE: DateType = 'payOrCancel'

/** 상태 표기("평상 = 회색 글자, 주의 = 배지"). 완료는 평상이라 tone 없음. */
const STATUS_MARK: Record<Status, { label: string; tone: 'neutral' | null }> = {
  completed: { label: '완료', tone: null },
  canceled: { label: '취소', tone: 'neutral' },
  partiallyCanceled: { label: '부분취소', tone: 'neutral' },
}
const STATUSES: readonly Status[] = ['completed', 'canceled', 'partiallyCanceled']

const PAY_TYPE_LABEL: Record<PayType, string> = {
  terminal: '단말기',
  keyin: '키인',
  online: '온라인',
  recurring: '정기결제',
  easy: '간편결제',
}
const PAY_TYPES: readonly PayType[] = ['terminal', 'keyin', 'online', 'recurring', 'easy']

const PRESET_LABEL: Record<PeriodPreset, string> = {
  today: '오늘',
  week: '1주일',
  month: '1개월',
  threeMonths: '3개월',
}
const PRESET_SUMMARY: Record<PeriodPreset, string> = {
  today: '오늘',
  week: '최근 1주일',
  month: '최근 1개월',
  threeMonths: '최근 3개월',
}

type Filters = { preset: PeriodPreset; statuses: Status[]; payType: PayType | null }
const DEFAULT_FILTERS: Filters = { preset: 'week', statuses: [], payType: null }

/** 검색 최소 글자 수(서버 계약). 그보다 짧으면 조건에 넣지 않고 칸 아래에 알린다. */
const SEARCH_MIN = 2

type Row = {
  id: string
  product: string
  approvalNo: string
  payType: PayType
  status: Status
  /** 결제 시각 */
  paidAt: string
  /** 마지막 상태 시각(완료면 결제 시각, 취소·부분취소면 취소 시각). 목록 정렬·날짜 묶음 기준. */
  lastAt: string
  /** 결제 금액 */
  amount: number
  /** 취소된 금액(부분취소) */
  canceledAmount: number
}

const HOUR = 3_600_000

/** 더미 3건: 완료·취소·부분취소. 누가 봐도 가짜인 값. 취소 건은 9일 전 결제라 "결제일" 기준에서 기간에 따라 빠진다. */
function dummyRows(now: number): Row[] {
  const at = (hoursAgo: number) => new Date(now - hoursAgo * HOUR).toISOString()
  return [
    {
      id: 'r1',
      product: '샘플 상품 A',
      approvalNo: '30012345',
      payType: 'terminal',
      status: 'completed',
      paidAt: at(1),
      lastAt: at(1),
      amount: 12_000,
      canceledAmount: 0,
    },
    {
      id: 'r2',
      product: '샘플 상품 B',
      approvalNo: '30023456',
      payType: 'keyin',
      status: 'canceled',
      paidAt: at(9 * 24),
      lastAt: at(3),
      amount: 30_000,
      canceledAmount: 30_000,
    },
    {
      id: 'r3',
      product: '샘플 상품 C',
      approvalNo: '30034567',
      payType: 'online',
      status: 'partiallyCanceled',
      paidAt: at(26),
      lastAt: at(20),
      amount: 20_000,
      canceledAmount: 13_000,
    },
  ]
}

type ScreenProps = { scenario: Scenario; scope: ScopeData }

/** `/preview/tx-filter`: 거래내역 필터 시안 A/B(개발 서버 전용, 실제 화면·API와 연결 없음). */
export function TxFilterScreen({ scope }: ScreenProps) {
  const locale = useLocale()
  const [variant, setVariant] = useState<Variant>('a')
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [dateType, setDateType] = useState<DateType>(DEFAULT_DATE_TYPE)
  const [sheet, setSheet] = useState<'filter' | 'dateType' | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [now] = useState(() => Date.now())

  const query = searchText.trim()
  const searchActive = query.length >= SEARCH_MIN
  const range = periodRange(filters.preset, new Date(now))
  const inRange = (iso: string) => {
    const day = toDateKey(iso)
    return day >= range.from && day <= range.to
  }
  const rows = dummyRows(now).filter(
    (row) =>
      (dateType === 'pay' ? inRange(row.paidAt) : inRange(row.paidAt) || inRange(row.lastAt)) &&
      (filters.statuses.length === 0 || filters.statuses.includes(row.status)) &&
      (filters.payType === null || row.payType === filters.payType) &&
      (!searchActive || row.approvalNo.startsWith(query) || row.product.includes(query)),
  )
  // 합계: 결제마다 지금 남은 금액(취소 0, 부분취소는 남은 금액).
  const total = rows.reduce((sum, row) => sum + row.amount - row.canceledAmount, 0)

  // 요약 줄: 기간은 늘, 나머지는 기본값이 아닐 때만. B는 기간 기준을 따로 된 버튼이 보여 주므로 요약에 넣지 않는다.
  const parts = [
    PRESET_SUMMARY[filters.preset],
    variant === 'a' && dateType !== DEFAULT_DATE_TYPE ? `${DATE_TYPE_LABEL[dateType]} 기준` : null,
    filters.statuses.length > 0
      ? STATUSES.filter((s) => filters.statuses.includes(s))
          .map((s) => STATUS_MARK[s].label)
          .join('·')
      : null,
    filters.payType ? PAY_TYPE_LABEL[filters.payType] : null,
  ].filter((part): part is string => part !== null)

  const showMerchant = scope.merchants.length > 1

  return (
    <>
      <PageHeader title="거래내역" backTo="/preview" />
      <PageContent>
        {/* 시안 전용 줄: 실제 화면에는 없다(점선 상자로 구분). */}
        <div className="flex flex-col gap-2 rounded-2xl border-2 border-dashed border-input p-4">
          <ChipGroup
            label="시안"
            size="compact"
            options={VARIANT_OPTIONS}
            value={variant}
            onValueChange={(next) => {
              setVariant(next)
              setSheet(null)
            }}
          />
          <p className="text-sm text-muted-foreground">{VARIANT_NOTE[variant]}</p>
        </div>

        <div className="flex flex-col gap-1">
          <div className="-mt-1 flex items-start gap-1">
            <button
              type="button"
              onClick={() => setSheet('filter')}
              aria-haspopup="dialog"
              aria-label={`조회 조건 변경. 현재 ${parts.join(', ')}`}
              className="-ml-2 flex min-h-12 min-w-0 flex-1 items-start gap-1 rounded-2xl px-2 py-3 text-left transition-colors outline-none hover:bg-card/60 active:bg-card"
            >
              <MetaLine className="min-w-0 text-base font-semibold break-words tabular-nums" items={parts} />
              <ToolIcon icon={ChevronDown24Regular} className="text-muted-foreground" />
            </button>
            {!searchOpen && (
              <Button
                variant="ghost"
                size="icon"
                className="-mr-2 shrink-0"
                aria-label="검색"
                onClick={() => setSearchOpen(true)}
              >
                <ToolIcon icon={Search24Regular} />
              </Button>
            )}
          </div>

          {variant === 'b' && (
            // B: 기간 기준은 요약 줄 바로 아래 작은 버튼. 지금 기준을 늘 글자로 보여 준다(기본값이어도).
            <Button
              variant="ghost"
              className="-ml-2 h-auto min-h-11 gap-1 self-start px-2 py-2 text-sm font-semibold text-muted-foreground"
              aria-haspopup="dialog"
              aria-label={`기간 기준 바꾸기. 지금 ${DATE_TYPE_LABEL[dateType]} 기준`}
              onClick={() => setSheet('dateType')}
            >
              {DATE_TYPE_LABEL[dateType]} 기준
              <ToolIcon icon={ChevronDown24Regular} size="sm" />
            </Button>
          )}
        </div>

        {searchOpen && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <SearchField
                value={searchText}
                onValueChange={setSearchText}
                label="번호 앞부분 또는 상품명"
                placeholder="검색"
                clearLabel="검색어 지우기"
              />
              <Button
                variant="ghost"
                className="shrink-0 px-3"
                onClick={() => {
                  setSearchText('')
                  setSearchOpen(false)
                }}
              >
                닫기
              </Button>
            </div>
            <p aria-live="polite" className="px-4 text-sm text-muted-foreground">
              {query.length > 0 && !searchActive ? `${SEARCH_MIN}글자 이상 입력해 주세요` : '번호 앞부분 또는 상품명'}
            </p>
          </div>
        )}

        <Card className="gap-1" aria-live="polite" aria-atomic>
          <p className="text-sm font-medium text-muted-foreground">조회 합계</p>
          <Amount value={total} size="hero" />
          <p className="text-base font-semibold tabular-nums">{rows.length}건</p>
          <p className="pt-2 text-xs text-muted-foreground">취소 금액은 빼고 더했어요</p>
        </Card>

        {rows.length === 0 ? (
          <Card padding="none">
            <EmptyState
              icon={searchActive ? magnifyingGlassIcon : undefined}
              title={searchActive ? `"${query}" 검색 결과가 없어요` : '조건에 맞는 거래가 없어요'}
            />
          </Card>
        ) : (
          <DayGroupedList
            items={rows}
            getTime={(row) => row.lastAt}
            getKey={(row) => row.id}
            renderRow={(row) => (
              <ListRow
                title={row.product}
                description={<MetaLine items={rowMeta(row, locale)} />}
                caption={showMerchant ? '테스트 가맹점 1호점' : undefined}
                // 취소: 결제 금액에 "−"(회색) + "취소" 표기. 부분취소: 남은 금액 + "부분취소" 표기(원금·취소액은 보조 줄).
                value={
                  <Amount
                    value={row.status === 'partiallyCanceled' ? row.amount - row.canceledAmount : row.amount}
                    canceled={row.status === 'canceled'}
                  />
                }
                valueDescription={<StatusMark {...STATUS_MARK[row.status]} />}
              />
            )}
            footer={<p className="text-center text-sm text-muted-foreground">시안 더미 3건이에요</p>}
          />
        )}
      </PageContent>

      <Sheet open={sheet === 'filter'} onOpenChange={(open) => setSheet(open ? 'filter' : null)}>
        <BottomSheetContent>
          <FilterBody
            // 시안을 바꾸면 초안을 새로 시작한다.
            key={variant}
            variant={variant}
            applied={filters}
            appliedDateType={dateType}
            onApply={(next, nextDateType) => {
              setFilters(next)
              setDateType(nextDateType)
              setSheet(null)
            }}
          />
        </BottomSheetContent>
      </Sheet>

      <Sheet open={sheet === 'dateType'} onOpenChange={(open) => setSheet(open ? 'dateType' : null)}>
        <BottomSheetContent>
          <BottomSheetHeader title="기간 기준">
            <SheetDescription className="sr-only">고르면 바로 적용돼요</SheetDescription>
          </BottomSheetHeader>
          <div className={cn(SHEET_BODY_CLASS, 'pt-1')}>
            {/* 하나만 고르는 짧은 선택이라 고르는 즉시 적용하고 닫는다([적용] 없음). */}
            <ToggleGroup
              type="single"
              spacing={2}
              aria-label="기간 기준"
              className={cn(GRID_CLASS, 'grid-cols-1')}
              value={dateType}
              onValueChange={(next) => {
                const picked = DATE_TYPES.find((item) => item === next)
                if (picked) setDateType(picked)
                setSheet(null)
              }}
            >
              {DATE_TYPES.map((item) => (
                <ToggleGroupItem
                  key={item}
                  value={item}
                  className={cn(GRID_ITEM_CLASS, 'flex-col items-start gap-0.5 px-4 py-3 text-left')}
                >
                  <span>{DATE_TYPE_LABEL[item]}</span>
                  <span className="text-sm font-normal opacity-80">{DATE_TYPE_HELP[item]}</span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </BottomSheetContent>
      </Sheet>
    </>
  )
}

/** 보조 줄: 마지막 상태 시각(취소면 "취소" 시각) · 결제 유형 · 상태별 덧붙임. */
function rowMeta(row: Row, locale: ReturnType<typeof useLocale>) {
  const time = formatTime(row.lastAt, locale)
  switch (row.status) {
    case 'completed':
      return [time, PAY_TYPE_LABEL[row.payType], `승인 ${row.approvalNo}`]
    case 'canceled':
      return [`${time} 취소`, PAY_TYPE_LABEL[row.payType], `결제 ${formatDateTimeLabel(row.paidAt, locale)}`]
    case 'partiallyCanceled':
      return [
        `${time} 부분취소`,
        PAY_TYPE_LABEL[row.payType],
        <span key="paid">
          결제 <Amount value={row.amount} />
        </span>,
        <span key="canceled">
          취소 <Amount value={row.canceledAmount} />
        </span>,
      ]
  }
}

/** 실제 필터 시트(`widgets/scoped-list` FilterSheet)와 같은 상자 격자 모양. */
const GRID_CLASS = 'grid w-full items-stretch'
const GRID_ITEM_CLASS = cn(SHEET_TOGGLE_ITEM_CLASS, 'w-full rounded-xl px-2 text-center')

/**
 * A의 기간 기준: 두 칸 세그먼트(회색 바탕 안 흰 칸). 아래 기간 상자(ink 채움)와 모양을 달리해
 * "무엇을 기준으로"와 "얼마 동안"이 다른 질문으로 보이게 한다.
 */
const SEGMENT_CLASS = 'grid w-full grid-cols-2 rounded-xl bg-secondary p-1'
const SEGMENT_ITEM_CLASS =
  'h-auto min-h-11 w-full rounded-lg border-0 bg-transparent px-2 py-2 text-base font-medium whitespace-normal text-muted-foreground shadow-none hover:bg-transparent hover:text-foreground data-[state=on]:bg-card data-[state=on]:font-semibold data-[state=on]:text-foreground data-[state=on]:shadow-[0_1px_2px_rgb(25_30_40/0.12)] data-[state=on]:hover:bg-card'

const ALL = 'all'

type FilterBodyProps = {
  variant: Variant
  applied: Filters
  appliedDateType: DateType
  onApply: (next: Filters, dateType: DateType) => void
}

/** 조회 조건 시트 본문. 시트 안 선택은 초안이고 [적용]을 눌러야 반영된다(실제 시트와 같음). */
function FilterBody({ variant, applied, appliedDateType, onApply }: FilterBodyProps) {
  const [draft, setDraft] = useState<Filters>(applied)
  const [draftDateType, setDraftDateType] = useState<DateType>(appliedDateType)
  const update = (next: Partial<Filters>) => setDraft((prev) => ({ ...prev, ...next }))

  // B: "전체"를 고르면 나머지를 지우고, 셋 다 고르면 전체와 같으므로 전체로 접는다.
  const pickStatusesB = (next: string[]) => {
    if (next.includes(ALL) && draft.statuses.length > 0) return update({ statuses: [] })
    const picked = STATUSES.filter((status) => next.includes(status))
    update({ statuses: picked.length === STATUSES.length ? [] : picked })
  }

  return (
    <>
      <BottomSheetHeader title="조회 조건">
        <SheetDescription className="sr-only">조건을 고르고 적용을 눌러 주세요</SheetDescription>
      </BottomSheetHeader>

      <div className={cn(SHEET_BODY_CLASS, 'gap-7 pt-1')}>
        <section className="flex flex-col gap-2">
          <h3 className="text-base font-bold">기간</h3>
          {variant === 'a' && (
            <ToggleGroup
              type="single"
              spacing={1}
              aria-label="기간 기준"
              className={SEGMENT_CLASS}
              value={draftDateType}
              onValueChange={(next) => {
                const picked = DATE_TYPES.find((item) => item === next)
                if (picked) setDraftDateType(picked)
              }}
            >
              {DATE_TYPES.map((item) => (
                <ToggleGroupItem key={item} value={item} className={SEGMENT_ITEM_CLASS}>
                  {DATE_TYPE_LABEL[item]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          <ToggleGroup
            type="single"
            spacing={2}
            aria-label="기간"
            className={cn(GRID_CLASS, 'grid-cols-[repeat(auto-fill,minmax(min(100%,4.25rem),1fr))]')}
            value={draft.preset}
            onValueChange={(next) => {
              const preset = PERIOD_PRESETS.find((item) => item === next)
              if (preset) update({ preset })
            }}
          >
            {PERIOD_PRESETS.map((preset) => (
              <ToggleGroupItem key={preset} value={preset} className={GRID_ITEM_CLASS}>
                {PRESET_LABEL[preset]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="text-sm text-muted-foreground">
            {variant === 'a' ? DATE_TYPE_HELP[draftDateType] : '한 번에 최대 3개월까지 조회할 수 있어요'}
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-base font-bold">상태</h3>
          {variant === 'a' ? (
            <ToggleGroup
              type="multiple"
              spacing={2}
              aria-label="상태"
              className={cn(GRID_CLASS, 'grid-cols-[repeat(auto-fill,minmax(min(100%,6rem),1fr))]')}
              value={draft.statuses}
              onValueChange={(next) => update({ statuses: STATUSES.filter((status) => next.includes(status)) })}
            >
              {STATUSES.map((status) => (
                <ToggleGroupItem key={status} value={status} className={GRID_ITEM_CLASS}>
                  {STATUS_MARK[status].label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          ) : (
            <ToggleGroup
              type="multiple"
              spacing={2}
              aria-label="상태"
              className={cn(GRID_CLASS, 'grid-cols-[repeat(auto-fill,minmax(min(100%,6rem),1fr))]')}
              value={draft.statuses.length === 0 ? [ALL] : draft.statuses}
              onValueChange={pickStatusesB}
            >
              <ToggleGroupItem value={ALL} className={GRID_ITEM_CLASS}>
                전체
              </ToggleGroupItem>
              {STATUSES.map((status) => (
                <ToggleGroupItem key={status} value={status} className={GRID_ITEM_CLASS}>
                  {STATUS_MARK[status].label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          <p className="text-sm text-muted-foreground">
            {variant === 'a' ? '여러 개 고를 수 있어요. 고르지 않으면 전체예요' : '여러 개 고를 수 있어요'}
          </p>
        </section>

        <section className="flex flex-col gap-2 pb-2">
          <h3 className="text-base font-bold">결제 유형</h3>
          <ToggleGroup
            type="single"
            spacing={2}
            aria-label="결제 유형"
            className={cn(GRID_CLASS, 'grid-cols-[repeat(auto-fill,minmax(min(100%,6rem),1fr))]')}
            value={draft.payType ?? ALL}
            onValueChange={(next) => {
              if (next === ALL) update({ payType: null })
              const payType = PAY_TYPES.find((item) => item === next)
              if (payType) update({ payType })
            }}
          >
            <ToggleGroupItem value={ALL} className={GRID_ITEM_CLASS}>
              전체
            </ToggleGroupItem>
            {PAY_TYPES.map((payType) => (
              <ToggleGroupItem key={payType} value={payType} className={GRID_ITEM_CLASS}>
                {PAY_TYPE_LABEL[payType]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </section>
      </div>

      <SheetFooter className={cn(SHEET_FOOTER_CLASS, 'grid grid-cols-[1fr_2fr]')}>
        <Button
          variant="secondary"
          size="lg"
          className="h-auto px-3 whitespace-normal"
          onClick={() => {
            setDraft(DEFAULT_FILTERS)
            // B는 기간 기준을 시트 밖에서 고르므로 시트의 [초기화]가 건드리지 않는다(보이지 않는 값을 바꾸지 않게).
            if (variant === 'a') setDraftDateType(DEFAULT_DATE_TYPE)
          }}
        >
          초기화
        </Button>
        <Button size="lg" className="h-auto px-3 whitespace-normal" onClick={() => onApply(draft, draftDateType)}>
          적용
        </Button>
      </SheetFooter>
    </>
  )
}
