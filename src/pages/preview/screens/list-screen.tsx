import { useEffect, useRef, useState, type RefObject } from 'react'
import { ChevronLeft24Regular } from '@fluentui/react-icons/headless/svg/chevron-left'
import { ChevronRight24Regular } from '@fluentui/react-icons/headless/svg/chevron-right'
import { Options24Regular } from '@fluentui/react-icons/headless/svg/options'
import { useSearchParams } from 'react-router'

import { addDays, addMonths, periodRange, todayKey, toDateKey, type PeriodPreset } from '@/shared/lib/date'
import { formatTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { FilledAmountField } from '@/shared/ui/amount-field'
import { Badge, type BadgeTone } from '@/shared/ui/badge'
import {
  BOTTOM_SHEET_CLASS,
  SHEET_HEADER_CLASS,
  SHEET_TITLE_CLASS,
  SHEET_TOGGLE_ITEM_CLASS,
  SheetCloseButton,
} from '@/shared/ui/bottom-sheet'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { DayGroupedList } from '@/shared/ui/day-grouped-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow } from '@/shared/ui/list-row'
import { PageContent, PageHeader } from '@/shared/ui/page'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/shared/ui/sheet'
import { TextField } from '@/shared/ui/text-field'
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group'

import { usePreviewActions, useScopePath } from '../model/preview-store'
import { previewPath, type Scenario } from '../scenarios'
import { EMPTY_PATH, resolveScope, type ScopeData, type ScopePath } from '../scope'
import { ScopePicker } from '../ui/scope-picker'

type ScreenProps = { scenario: Scenario; scope: ScopeData }

/**
 * 목록 종류 표. 화면 코드는 종류를 보지 않고 이 표의 값(제목·상태·결제수단·배지 없는 상태)만 쓴다.
 * `plainStatuses`: 배지를 붙이지 않는 평상 상태("상태 배지는 예외에만"). 거래내역의 승인이 여기에 든다.
 * 실패·취소 요청·발송 내역은 상태 자체가 정보라 비워 두어 모든 행에 배지를 둔다.
 */
const KINDS = {
  sales: {
    title: '거래내역',
    statuses: ['승인', '취소', '부분취소'],
    plainStatuses: ['승인'],
    methods: ['카드', '간편결제', '계좌이체'],
  },
  failed: {
    title: '거래 실패 내역',
    statuses: ['한도 초과', '카드 오류', '기타'],
    plainStatuses: [],
    methods: ['카드', '간편결제'],
  },
  cancelRequests: {
    title: '거래 취소 요청 내역',
    statuses: ['처리 중', '완료', '거절'],
    plainStatuses: [],
    methods: ['카드', '간편결제'],
  },
  payRequests: {
    title: '결제 요청 발송 내역',
    statuses: ['결제 완료', '결제 대기', '기간 만료'],
    plainStatuses: [],
    methods: ['문자', '카카오톡'],
  },
} as const satisfies Record<
  string,
  { title: string; statuses: readonly string[]; plainStatuses: readonly string[]; methods: readonly string[] }
>
type Kind = keyof typeof KINDS

/** 발송 내역은 채널(결제수단 필터 값)을 미리 걸고 제목을 바꾼다. */
const CHANNELS: Record<string, { title: string; method: string }> = {
  sms: { title: '문자 발송 내역', method: '문자' },
  kakao: { title: '카카오톡 발송 내역', method: '카카오톡' },
}

const STATUS_TONE: Record<string, BadgeTone> = {
  승인: 'success',
  취소: 'neutral',
  부분취소: 'neutral',
  '한도 초과': 'warning',
  '카드 오류': 'warning',
  기타: 'warning',
  '처리 중': 'warning',
  완료: 'success',
  거절: 'warning',
  '결제 완료': 'success',
  '결제 대기': 'warning',
  '기간 만료': 'neutral',
}
/** 금액을 빼는(취소) 상태. 합계에서 뺀다. */
const NEGATIVE = new Set(['취소'])

/** 토글 글자와 요약 글자. 최대 조회 기간은 3개월(사용자 결정)이라 그 이상 프리셋은 두지 않는다. */
const PRESET_LABELS: Record<PeriodPreset, string> = { today: '오늘', week: '7일', month: '1개월', threeMonths: '3개월' }
const PRESET_SUMMARY: Record<PeriodPreset, string> = {
  today: '오늘',
  week: '최근 7일',
  month: '최근 1개월',
  threeMonths: '최근 3개월',
}
type Period = { type: 'preset'; preset: PeriodPreset } | { type: 'custom'; from: string; to: string }
const DEFAULT_PERIOD: Period = { type: 'preset', preset: 'week' }

type Filters = { status: string; method: string; min: number | null; max: number | null }
const ALL = '전체'
const EMPTY_FILTERS: Filters = { status: ALL, method: ALL, min: null, max: null }

/** 조회 조건 하나(필터 시트의 초안과 적용값이 같은 모양). 범위 경로는 모든 목록이 함께 쓰는 store 값. */
type Conditions = { period: Period; filters: Filters; path: ScopePath }

const isKind = (value: string | null): value is Kind => value !== null && Object.keys(KINDS).includes(value)
const rangeOf = (period: Period) => (period.type === 'preset' ? periodRange(period.preset) : period)
const shortDate = (key: string) => key.slice(5).replace('-', '.')
const periodSummary = (period: Period) =>
  period.type === 'preset' ? PRESET_SUMMARY[period.preset] : `${shortDate(period.from)} ~ ${shortDate(period.to)}`
const won = (value: number) => `${value.toLocaleString('ko-KR')}원`
const amountSummary = ({ min, max }: Filters) => {
  if (min !== null && max !== null) return `${min.toLocaleString('ko-KR')}~${won(max)}`
  if (min !== null) return `${won(min)} 이상`
  if (max !== null) return `${won(max)} 이하`
  return null
}

type Row = {
  id: string
  time: string
  product: string
  merchant: string
  method: string
  status: string
  amount: number
}

/** 더미 행 200개(최근 90일에 고르게). 범위 안 가맹점을 차례로 쓴다. 누가 봐도 가짜인 값. */
function dummyRows(kind: Kind, scope: ScopeData, now: number): Row[] {
  const { statuses, methods } = KINDS[kind]
  return Array.from({ length: 200 }, (_, index) => ({
    id: `row-${index}`,
    time: new Date(now - index * 10.8 * 3_600_000).toISOString(),
    product: `샘플 상품 ${String.fromCharCode(65 + (index % 5))}`,
    merchant: scope.merchants[index % scope.merchants.length]?.name ?? '',
    method: methods[index % methods.length] ?? '',
    status: statuses[index % 10 < 7 ? 0 : index % statuses.length] ?? '',
    amount: (((index * 7919) % 300) + 5) * 1000,
  }))
}

/** 한 번에 그리는 행 수(시안). 실제는 커서 페이지로 이어 붙인다. */
const PAGE = 20

/**
 * 목록 화면 하나(거래내역·실패·취소 요청·발송 내역). 조건 UI는 [필터] 버튼 하나(references 20절):
 * 목록 위 요약 한 줄(전체 폭 버튼, 기본값인 항목은 빼고) → 누르면 필터 시트. 그 아래 "총 N건 · 합계"(목록 응답 total 가정).
 * 가맹점은 범위를 고를 수 있을 때만(selectable) 요약과 시트에 나온다. 범위 값은 모든 목록이 함께 쓴다(앱 브리지 공유 가정).
 */
export function ListScreen({ scenario, scope }: ScreenProps) {
  const [params, setParams] = useSearchParams()
  const locale = useLocale()
  const { setPath } = usePreviewActions()
  const path = useScopePath(scenario.id)
  const rawKind = params.get('kind')
  const kind: Kind = isKind(rawKind) ? rawKind : 'sales'
  const channel = CHANNELS[params.get('channel') ?? '']
  const def = KINDS[kind]
  const defaults: Conditions = {
    period: DEFAULT_PERIOD,
    filters: { ...EMPTY_FILTERS, method: channel?.method ?? ALL },
    path: EMPTY_PATH,
  }

  const [period, setPeriod] = useState<Period>(defaults.period)
  const [filters, setFilters] = useState<Filters>(defaults.filters)
  const [open, setOpen] = useState(false)
  const [now] = useState(() => Date.now())

  // 홈의 "매출 상위 가맹점"에서 `mid`를 달고 들어오면 그 가맹점 범위로 바꾸고 주소에서는 지운다.
  const linkedMid = params.get('mid')
  useEffect(() => {
    if (!linkedMid) return
    setPath(scenario.id, { nodes: [], mid: linkedMid })
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('mid')
        return next
      },
      { replace: true },
    )
  }, [linkedMid, scenario.id, setPath, setParams])

  const range = rangeOf(period)
  const matched = dummyRows(kind, scope, now).filter((row) => {
    const day = toDateKey(row.time)
    return (
      day >= range.from &&
      day <= range.to &&
      (filters.status === ALL || row.status === filters.status) &&
      (filters.method === ALL || row.method === filters.method) &&
      (filters.min === null || row.amount >= filters.min) &&
      (filters.max === null || row.amount <= filters.max)
    )
  })
  const total = matched.reduce((sum, row) => sum + (NEGATIVE.has(row.status) ? -row.amount : row.amount), 0)
  const canceledCount = matched.filter((row) => NEGATIVE.has(row.status)).length

  // 요약: 기간 · 가맹점(여러 곳일 때) · 상태 · 결제수단 · 금액. 기본값인 상태·결제수단·금액은 뺀다.
  const summary = [
    periodSummary(period),
    scope.selectable ? (scope.selected?.name ?? '전체 가맹점') : null,
    filters.status !== defaults.filters.status ? filters.status : null,
    filters.method !== defaults.filters.method ? filters.method : null,
    amountSummary(filters),
  ].filter((part): part is string => part !== null)
  // [필터] 옆 숫자: 기본값에서 바꾼 조건 수(기간은 늘 있으므로 세지 않는다).
  const changedCount = [
    scope.selectable && scope.selected,
    filters.status !== defaults.filters.status,
    filters.method !== defaults.filters.method,
    amountSummary(filters),
  ].filter(Boolean).length

  return (
    <>
      <PageHeader title={channel?.title ?? def.title} backTo={previewPath('transactions', scenario.id)} />
      <PageContent>
        {/* 조회 조건 줄: 카드가 아닌 바탕 위 한 줄(아래 합계 카드와 위계를 나눔). 줄 전체가 버튼 하나(44px 이상). */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-label={`조회 조건 변경. 현재 ${summary.join(', ')}${changedCount > 0 ? `, 바꾼 조건 ${changedCount}개` : ''}`}
          className="-mx-1 flex min-h-12 items-center gap-3 rounded-2xl py-1 pr-1 pl-2 text-left outline-none hover:bg-card/60 active:bg-card"
        >
          <span className="min-w-0 flex-1 text-base font-semibold tabular-nums">{summary.join(' · ')}</span>
          <span className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-card px-4 text-sm font-semibold shadow-[0_1px_2px_rgb(25_30_40/0.08)]">
            <Options24Regular className="size-4" aria-hidden />
            필터
            {changedCount > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-xs text-card tabular-nums">
                {changedCount}
              </span>
            )}
          </span>
        </button>

        {/* 합계 카드: 금액이 주인공(28 굵게), 건수는 그 아래 보통 크기, 계산 기준은 가장 작게. 목록 응답 total 가정. */}
        <Card className="-mt-2 gap-1" aria-live="polite" aria-atomic>
          <p className="text-sm font-medium text-muted-foreground">조회 합계</p>
          <Amount value={total} size="hero" />
          <p className="text-base font-semibold tabular-nums">
            {matched.length.toLocaleString('ko-KR')}건
            {canceledCount > 0 && (
              <span className="font-normal text-muted-foreground">
                {' '}
                · 취소 {canceledCount.toLocaleString('ko-KR')}건 포함
              </span>
            )}
          </p>
          {canceledCount > 0 && <p className="pt-2 text-xs text-muted-foreground">취소 금액은 빼고 더했어요</p>}
        </Card>

        {matched.length === 0 ? (
          <EmptyState title="조건에 맞는 내역이 없어요" description="필터에서 조건을 바꿔 보세요." />
        ) : (
          <DayGroupedList
            items={matched.slice(0, PAGE)}
            getTime={(row) => row.time}
            getKey={(row) => row.id}
            renderRow={(row) => (
              <ListRow
                title={row.product}
                description={`${formatTime(row.time, locale)} · ${row.method}`}
                // 범위가 여러 곳일 때만 가맹점 이름을 붙인다(데이터 규칙).
                caption={scope.merchants.length > 1 ? row.merchant : undefined}
                value={<Amount value={row.amount} canceled={NEGATIVE.has(row.status)} />}
                valueDescription={
                  (def.plainStatuses as readonly string[]).includes(row.status) ? undefined : (
                    <Badge tone={STATUS_TONE[row.status] ?? 'neutral'}>{row.status}</Badge>
                  )
                }
              />
            )}
            footer={
              matched.length > PAGE && (
                <p className="text-center text-sm text-muted-foreground">
                  시안은 {PAGE}건까지 보여요(실제는 아래로 이어서 불러와요)
                </p>
              )
            }
          />
        )}
      </PageContent>

      <FilterSheet
        open={open}
        onOpenChange={setOpen}
        scenario={scenario}
        kind={kind}
        applied={{ period, filters, path }}
        defaults={defaults}
        onApply={(next) => {
          setPeriod(next.period)
          setFilters(next.filters)
          setPath(scenario.id, next.path)
          setOpen(false)
        }}
      />
    </>
  )
}

type FilterSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  scenario: Scenario
  kind: Kind
  applied: Conditions
  defaults: Conditions
  onApply: (next: Conditions) => void
}

/**
 * 필터 시트(shadcn 기본 Sheet, side="bottom"). 순서: 가맹점(여러 곳일 때) → 기간 → 상태 → 결제수단 → 금액, 하단 [초기화] [적용].
 * 시트 안 선택은 초안이고 [적용]을 눌러야 반영된다. 닫으면(X·바깥 탭·뒤로가기) 초안을 버린다(안쪽이 다시 그려짐).
 */
function FilterSheet({ open, onOpenChange, scenario, kind, applied, defaults, onApply }: FilterSheetProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className={BOTTOM_SHEET_CLASS}
        // 입력칸이 자동 포커스되면 키보드가 올라와 내용을 가린다. 제목에 포커스를 둔다.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          titleRef.current?.focus()
        }}
      >
        <FilterBody
          scenario={scenario}
          kind={kind}
          applied={applied}
          defaults={defaults}
          titleRef={titleRef}
          onApply={onApply}
        />
      </SheetContent>
    </Sheet>
  )
}

type FilterBodyProps = Omit<FilterSheetProps, 'open' | 'onOpenChange'> & {
  titleRef: RefObject<HTMLHeadingElement | null>
}

const PERIOD_OPTIONS: { value: string; label: string }[] = [
  ...(Object.keys(PRESET_LABELS) as PeriodPreset[]).map((preset) => ({ value: preset, label: PRESET_LABELS[preset] })),
  { value: 'custom', label: '직접 설정' },
]

/**
 * 토글 묶음 사용 방식: 칩처럼 떨어뜨려(spacing) 줄바꿈한다. 모양은 `SHEET_TOGGLE_ITEM_CLASS`(회색 알약 → 고르면 ink 채움).
 * shadcn 기본 `accent` 선택색은 이 저장소 토큰에서 바탕과 거의 같아 구분되지 않으므로 사용처 className으로 바꾼다.
 */
const TOGGLE_ITEM_CLASS = SHEET_TOGGLE_ITEM_CLASS

function FilterBody({ scenario, kind, applied, defaults, titleRef, onApply }: FilterBodyProps) {
  const [draft, setDraft] = useState<Conditions>(applied)
  const [step, setStep] = useState<'conditions' | 'scope'>('conditions')
  // 단계가 바뀌면 누른 버튼이 사라지므로 새 단계의 제목으로 포커스를 옮긴다(스크린리더가 단계 전환을 알게).
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    titleRef.current?.focus()
  }, [step, titleRef])
  const [maxTouched, setMaxTouched] = useState(false)
  const def = KINDS[kind]
  const draftScope = resolveScope(scenario, draft.path)
  const today = todayKey()
  const custom = draft.period.type === 'custom' ? draft.period : null
  const mode = draft.period.type === 'preset' ? draft.period.preset : 'custom'

  // 직접 설정: "최대 3개월"은 한 번에 조회하는 길이(사용자 결정). 과거 날짜는 막지 않고 미래만 막는다.
  // 고를 수 없는 날짜는 칸의 min·max로 미리 막고(오류보다 예방), 직접 타이핑한 값은 문구로 알리고 [적용]을 막는다.
  const fromMin = custom ? addDays(addMonths(custom.to, -3), 1) : undefined
  const toLimit = custom ? addDays(addMonths(custom.from, 3), -1) : today
  const toMax = toLimit < today ? toLimit : today
  const periodError = !custom
    ? undefined
    : custom.from > custom.to
      ? '종료일은 시작일과 같거나 뒤여야 해요'
      : custom.from < addDays(addMonths(custom.to, -3), 1)
        ? '기간은 최대 3개월까지 고를 수 있어요'
        : undefined
  const amountInvalid =
    draft.filters.min !== null && draft.filters.max !== null && draft.filters.min > draft.filters.max
  const setFilters = (next: Partial<Filters>) => setDraft({ ...draft, filters: { ...draft.filters, ...next } })

  // 가맹점 고르기는 시트를 겹쳐 열지 않고 같은 시트 안의 단계로 바꾼다(뒤로 버튼으로 조건 화면에 돌아옴).
  if (step === 'scope') {
    return (
      <>
        <SheetHeader className={SHEET_HEADER_CLASS}>
          <Button
            variant="ghost"
            size="icon"
            className="-ml-3"
            aria-label="조회 조건으로 돌아가기"
            onClick={() => setStep('conditions')}
          >
            <ChevronLeft24Regular className="size-6" aria-hidden />
          </Button>
          <SheetTitle ref={titleRef} tabIndex={-1} className={SHEET_TITLE_CLASS}>
            가맹점
          </SheetTitle>
          <SheetCloseButton />
          <SheetDescription className="sr-only">가맹점을 고르면 조회 조건으로 돌아가요</SheetDescription>
        </SheetHeader>
        <ScopePicker
          scenario={scenario}
          value={draft.path}
          onDone={(path) => {
            setDraft({ ...draft, path })
            setStep('conditions')
          }}
        />
      </>
    )
  }

  return (
    <>
      <SheetHeader className={SHEET_HEADER_CLASS}>
        <SheetTitle ref={titleRef} tabIndex={-1} className={SHEET_TITLE_CLASS}>
          조회 조건
        </SheetTitle>
        <SheetCloseButton />
        <SheetDescription className="sr-only">조건을 고르고 적용을 눌러 주세요</SheetDescription>
      </SheetHeader>

      <div className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto overscroll-contain px-6 pt-1 pb-6">
        {draftScope.selectable && (
          <section className="flex flex-col gap-2">
            <h3 className="text-base font-bold">가맹점</h3>
            <Button
              variant="secondary"
              className="min-h-14 w-full justify-between rounded-2xl px-4 text-left"
              onClick={() => setStep('scope')}
              aria-label={`가맹점 고르기, 지금 ${draftScope.selected?.name ?? '전체 가맹점'}`}
            >
              <span className="min-w-0">{draftScope.selected?.name ?? '전체 가맹점'}</span>
              <ChevronRight24Regular className="text-muted-foreground" aria-hidden />
            </Button>
          </section>
        )}

        <section className="flex flex-col gap-2">
          <h3 className="text-base font-bold">기간</h3>
          <ToggleGroup
            type="single"
            spacing={2}
            aria-label="기간"
            className="flex-wrap"
            value={mode}
            onValueChange={(value) => {
              // 빈 값(선택 해제)은 무시한다: 라디오처럼 늘 하나가 골라져 있다.
              if (!value) return
              const preset = (Object.keys(PRESET_LABELS) as PeriodPreset[]).find((item) => item === value)
              const current = rangeOf(draft.period)
              setDraft({
                ...draft,
                period: preset ? { type: 'preset', preset } : { type: 'custom', from: current.from, to: current.to },
              })
            }}
          >
            {PERIOD_OPTIONS.map((option) => (
              <ToggleGroupItem key={option.value} value={option.value} className={TOGGLE_ITEM_CLASS}>
                {option.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {custom && (
            <div className="flex flex-col gap-3 pt-2">
              <TextField
                label="시작일"
                type="date"
                min={fromMin}
                max={custom.to}
                value={custom.from}
                onChange={(event) => setDraft({ ...draft, period: { ...custom, from: event.target.value } })}
              />
              <TextField
                label="종료일"
                type="date"
                min={custom.from}
                max={toMax}
                value={custom.to}
                onChange={(event) => setDraft({ ...draft, period: { ...custom, to: event.target.value } })}
                error={periodError}
              />
            </div>
          )}
          <p className="text-sm text-muted-foreground">한 번에 최대 3개월까지 조회할 수 있어요</p>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-base font-bold">상태</h3>
          <ToggleGroup
            type="single"
            spacing={2}
            aria-label="상태"
            className="flex-wrap"
            value={draft.filters.status}
            onValueChange={(status) => {
              if (status) setFilters({ status })
            }}
          >
            {[ALL, ...def.statuses].map((item) => (
              <ToggleGroupItem key={item} value={item} className={TOGGLE_ITEM_CLASS}>
                {item}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-base font-bold">결제수단</h3>
          <ToggleGroup
            type="single"
            spacing={2}
            aria-label="결제수단"
            className="flex-wrap"
            value={draft.filters.method}
            onValueChange={(method) => {
              if (method) setFilters({ method })
            }}
          >
            {[ALL, ...def.methods].map((item) => (
              <ToggleGroupItem key={item} value={item} className={TOGGLE_ITEM_CLASS}>
                {item}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </section>

        <section className="flex flex-col gap-3 pb-2">
          <h3 className="text-base font-bold">금액</h3>
          <FilledAmountField label="최소 금액" value={draft.filters.min} onValueChange={(min) => setFilters({ min })} />
          <FilledAmountField
            label="최대 금액"
            value={draft.filters.max}
            onValueChange={(max) => setFilters({ max })}
            onBlur={() => setMaxTouched(true)}
            hint="정확한 금액은 두 칸에 같은 금액을 넣어 주세요"
            // 최소 > 최대는 칸에서 벗어날 때만 알린다(입력 중에는 띄우지 않음).
            error={maxTouched && amountInvalid ? '최대 금액은 최소 금액보다 크거나 같아야 해요' : undefined}
          />
        </section>
      </div>

      <SheetFooter className="flex-row border-t px-6">
        {/* 초기화는 기본값으로만 되돌리고 시트는 닫지 않는다. */}
        <Button variant="secondary" size="lg" className="flex-1" onClick={() => setDraft(defaults)}>
          초기화
        </Button>
        <Button
          size="lg"
          className="flex-[2]"
          disabled={periodError !== undefined || amountInvalid}
          onClick={() => onApply(draft)}
        >
          적용
        </Button>
      </SheetFooter>
    </>
  )
}
