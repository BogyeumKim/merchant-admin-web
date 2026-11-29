import { useEffect, useRef, useState } from 'react'
import { ChevronDown, SlidersHorizontal, Store } from 'lucide-react'
import { useSearchParams } from 'react-router'

import { cn } from '@/shared/lib/utils'
import { periodRange, todayKey, toDateKey, type PeriodPreset } from '@/shared/lib/date'
import { formatTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { AmountField } from '@/shared/ui/amount-field'
import { Badge, type BadgeTone } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ChipGroup } from '@/shared/ui/chip-group'
import { DayGroupedList } from '@/shared/ui/day-grouped-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow } from '@/shared/ui/list-row'
import { PageContent, PageHeader } from '@/shared/ui/page'
import { TextField } from '@/shared/ui/text-field'

import { usePreviewActions } from '../model/preview-store'
import { previewPath, type Scenario } from '../scenarios'
import type { ScopeData } from '../scope'
import { PreviewSheet, PreviewSheetFooter, PreviewSheetHeader, PreviewSheetScroll } from '../ui/preview-sheet'
import { ScopeSheet } from '../ui/scope-sheet'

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
  '한도 초과': 'danger',
  '카드 오류': 'danger',
  기타: 'danger',
  '처리 중': 'warning',
  완료: 'success',
  거절: 'danger',
  '결제 완료': 'success',
  '결제 대기': 'warning',
  '기간 만료': 'neutral',
}
/** 금액을 빼는(취소) 상태. 합계에서 뺀다. */
const NEGATIVE = new Set(['취소'])

const PRESET_LABELS: Record<PeriodPreset, string> = { today: '오늘', week: '1주', month: '1개월', threeMonths: '3개월' }
type Period = { type: 'preset'; preset: PeriodPreset } | { type: 'custom'; from: string; to: string }
const DEFAULT_PRESET: PeriodPreset = 'week'
const DEFAULT_PERIOD: Period = { type: 'preset', preset: DEFAULT_PRESET }

type Filters = { status: string; method: string; min: number | null; max: number | null }
const ALL = '전체'
const EMPTY_FILTERS: Filters = { status: ALL, method: ALL, min: null, max: null }
const filterCount = (filters: Filters) =>
  Number(filters.status !== ALL) + Number(filters.method !== ALL) + Number(filters.min !== null || filters.max !== null)

const isKind = (value: string | null): value is Kind => value !== null && Object.keys(KINDS).includes(value)
const rangeOf = (period: Period) => (period.type === 'preset' ? periodRange(period.preset) : period)
const shortDate = (key: string) => key.slice(5).replace('-', '.')
const periodLabel = (period: Period) =>
  period.type === 'preset' ? PRESET_LABELS[period.preset] : `${shortDate(period.from)} ~ ${shortDate(period.to)}`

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
 * 목록 화면 하나(거래내역·실패·취소 요청·발송 내역). 헤더 아래 칩 줄 `[가맹점 ▾] [기간 ▾] [필터 (N)]`,
 * 그 아래 요약 한 줄(목록 응답의 total 가정), 날짜 묶음 목록.
 * 가맹점 칩은 범위를 고를 수 있을 때만(selectable) 보인다. 범위 값은 시안 store 하나를 모든 목록이 함께 쓴다(앱 브리지 공유 가정).
 */
export function ListScreen({ scenario, scope }: ScreenProps) {
  const [params, setParams] = useSearchParams()
  const locale = useLocale()
  const { setPath } = usePreviewActions()
  const rawKind = params.get('kind')
  const kind: Kind = isKind(rawKind) ? rawKind : 'sales'
  const channel = CHANNELS[params.get('channel') ?? '']
  const def = KINDS[kind]

  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD)
  const [filters, setFilters] = useState<Filters>({ ...EMPTY_FILTERS, method: channel?.method ?? ALL })
  const [sheet, setSheet] = useState<'scope' | 'period' | 'filter' | null>(null)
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
  const count = filterCount(filters)

  return (
    <>
      <PageHeader title={channel?.title ?? def.title} backTo={previewPath('transactions', scenario.id)} />
      <PageContent>
        <div className="flex flex-wrap gap-2">
          {scope.selectable && (
            <FilterChip
              icon={<Store className="size-4" aria-hidden />}
              label={scope.selected?.name ?? '전체 가맹점'}
              ariaLabel={`가맹점: ${scope.selected?.name ?? '전체 가맹점'}, 바꾸기`}
              active={scope.selected !== null}
              onClick={() => setSheet('scope')}
            />
          )}
          <FilterChip
            label={periodLabel(period)}
            ariaLabel={`기간: ${periodLabel(period)}, 바꾸기`}
            active={period.type === 'custom' || period.preset !== DEFAULT_PRESET}
            onClick={() => setSheet('period')}
          />
          <FilterChip
            icon={<SlidersHorizontal className="size-4" aria-hidden />}
            label={count > 0 ? `필터 (${count})` : '필터'}
            ariaLabel={count > 0 ? `필터, ${count}개 적용됨` : '필터'}
            active={count > 0}
            onClick={() => setSheet('filter')}
            chevron={false}
          />
        </div>

        <p className="px-1 text-base font-semibold tabular-nums" aria-live="polite">
          {matched.length.toLocaleString('ko-KR')}건 · <Amount value={total} />
        </p>

        {matched.length === 0 ? (
          <EmptyState title="조건에 맞는 내역이 없어요" description="기간이나 필터를 바꿔 보세요." />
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

      <ScopeSheet
        scenario={scenario}
        open={sheet === 'scope'}
        onOpenChange={(open) => setSheet(open ? 'scope' : null)}
      />
      <PeriodSheet
        open={sheet === 'period'}
        value={period}
        onOpenChange={(open) => setSheet(open ? 'period' : null)}
        onApply={(next) => {
          setPeriod(next)
          setSheet(null)
        }}
      />
      <FilterSheet
        open={sheet === 'filter'}
        kind={kind}
        value={filters}
        onOpenChange={(open) => setSheet(open ? 'filter' : null)}
        onApply={(next) => {
          setFilters(next)
          setSheet(null)
        }}
      />
    </>
  )
}

type FilterChipProps = {
  label: string
  ariaLabel: string
  active: boolean
  icon?: React.ReactNode
  chevron?: boolean
  onClick: () => void
}

/** 칩 줄 버튼(시트를 연다). 기본값과 다르면 중립 강조(ink 채움, ChipGroup 선택과 같은 색). 높이 44 이상. */
function FilterChip({ label, ariaLabel, active, icon, chevron = true, onClick }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border px-4 py-2 text-left text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        active
          ? 'border-transparent bg-ink text-card'
          : 'border-border bg-card text-foreground hover:bg-muted/60 active:bg-muted',
      )}
    >
      {icon}
      <span className="min-w-0 tabular-nums">{label}</span>
      {chevron && <ChevronDown className="size-4 shrink-0" aria-hidden />}
    </button>
  )
}

type PeriodSheetProps = {
  open: boolean
  value: Period
  onOpenChange: (open: boolean) => void
  onApply: (period: Period) => void
}

const PERIOD_OPTIONS = [
  ...(Object.keys(PRESET_LABELS) as PeriodPreset[]).map((preset) => ({ value: preset, label: PRESET_LABELS[preset] })),
  { value: 'custom', label: '직접 설정' },
] as const satisfies readonly { value: string; label: string }[]

/** 기간 시트: 프리셋은 고르는 즉시 적용, 직접 설정만 시작일·종료일을 넣고 [적용하기](references 19-2 A안). */
function PeriodSheet({ open, value, onOpenChange, onApply }: PeriodSheetProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  return (
    <PreviewSheet
      open={open}
      onOpenChange={onOpenChange}
      described={false}
      onOpenAutoFocus={(event) => {
        event.preventDefault()
        titleRef.current?.focus()
      }}
    >
      <PeriodBody value={value} titleRef={titleRef} onApply={onApply} />
    </PreviewSheet>
  )
}

function PeriodBody({
  value,
  titleRef,
  onApply,
}: Pick<PeriodSheetProps, 'value' | 'onApply'> & { titleRef: React.RefObject<HTMLHeadingElement | null> }) {
  const today = todayKey()
  const initial = rangeOf(value)
  const [mode, setMode] = useState<string>(value.type === 'preset' ? value.preset : 'custom')
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const custom = mode === 'custom'
  const invalid = from > to

  return (
    <>
      <PreviewSheetScroll>
        <PreviewSheetHeader title="기간" titleRef={titleRef} />
        <div className="flex flex-col gap-4 px-6 pt-2 pb-4">
          <ChipGroup
            label="조회 기간"
            options={PERIOD_OPTIONS}
            value={mode}
            onValueChange={(next) => {
              setMode(next)
              const preset = (Object.keys(PRESET_LABELS) as PeriodPreset[]).find((item) => item === next)
              if (preset) onApply({ type: 'preset', preset })
            }}
          />
          {custom && (
            <div className="flex flex-col gap-3">
              <TextField
                label="시작일"
                type="date"
                max={today}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              <TextField
                label="종료일"
                type="date"
                max={today}
                value={to}
                onChange={(e) => setTo(e.target.value)}
                error={invalid ? '종료일은 시작일과 같거나 뒤여야 해요' : undefined}
              />
            </div>
          )}
          {/* 상한은 서버 결정 전이라 자리만 둔다(references 19-2). */}
          <p className="text-sm text-muted-foreground">최대 조회 기간은 [미정]이에요</p>
        </div>
      </PreviewSheetScroll>
      {custom && (
        <PreviewSheetFooter>
          <Button size="lg" className="w-full" disabled={invalid} onClick={() => onApply({ type: 'custom', from, to })}>
            적용하기
          </Button>
        </PreviewSheetFooter>
      )}
    </>
  )
}

type FilterSheetProps = {
  open: boolean
  kind: Kind
  value: Filters
  onOpenChange: (open: boolean) => void
  onApply: (filters: Filters) => void
}

/** 필터 시트: 상태 → 결제수단 → 금액(최소·최대). 고르기 쉬운 것을 위에, 입력이 필요한 것을 아래에(references 19-3). */
function FilterSheet({ open, kind, value, onOpenChange, onApply }: FilterSheetProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  return (
    <PreviewSheet
      open={open}
      onOpenChange={onOpenChange}
      described={false}
      onOpenAutoFocus={(event) => {
        event.preventDefault()
        titleRef.current?.focus()
      }}
    >
      <FilterBody kind={kind} value={value} titleRef={titleRef} onApply={onApply} />
    </PreviewSheet>
  )
}

function FilterBody({
  kind,
  value,
  titleRef,
  onApply,
}: Pick<FilterSheetProps, 'kind' | 'value' | 'onApply'> & { titleRef: React.RefObject<HTMLHeadingElement | null> }) {
  const [draft, setDraft] = useState<Filters>(value)
  const [maxTouched, setMaxTouched] = useState(false)
  const def = KINDS[kind]
  const toOptions = (items: readonly string[]) => [ALL, ...items].map((item) => ({ value: item, label: item }))
  // 최소 > 최대는 칸에서 벗어날 때만 알린다(입력 중에는 띄우지 않음).
  const rangeError =
    maxTouched && draft.min !== null && draft.max !== null && draft.min > draft.max
      ? '최대 금액은 최소 금액보다 크거나 같아야 해요'
      : undefined

  return (
    <>
      <PreviewSheetScroll>
        <PreviewSheetHeader title="필터" titleRef={titleRef} />
        <div className="flex flex-col gap-6 px-6 pt-2 pb-4">
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">상태</h3>
            <ChipGroup
              label="상태"
              options={toOptions(def.statuses)}
              value={draft.status}
              onValueChange={(status) => setDraft({ ...draft, status })}
            />
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">결제수단</h3>
            <ChipGroup
              label="결제수단"
              options={toOptions(def.methods)}
              value={draft.method}
              onValueChange={(method) => setDraft({ ...draft, method })}
            />
          </section>
          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold">금액</h3>
            <AmountField label="최소 금액" value={draft.min} onValueChange={(min) => setDraft({ ...draft, min })} />
            <AmountField
              label="최대 금액"
              value={draft.max}
              onValueChange={(max) => setDraft({ ...draft, max })}
              onBlur={() => setMaxTouched(true)}
              hint="정확한 금액은 두 칸에 같은 금액을 넣어 주세요"
              error={rangeError}
            />
          </section>
        </div>
      </PreviewSheetScroll>
      <PreviewSheetFooter>
        <Button size="lg" variant="secondary" className="flex-1" onClick={() => setDraft(EMPTY_FILTERS)}>
          초기화
        </Button>
        <Button
          size="lg"
          className="flex-[2]"
          disabled={draft.min !== null && draft.max !== null && draft.min > draft.max}
          onClick={() => onApply(draft)}
        >
          적용하기
        </Button>
      </PreviewSheetFooter>
    </>
  )
}
