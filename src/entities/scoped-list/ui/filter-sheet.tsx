import { useEffect, useRef, useState, type ComponentProps, type RefObject } from 'react'
import { ChevronRight } from 'lucide-react'
import { enUS, ko } from 'react-day-picker/locale'

import type { MerchantScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import {
  calendarDateToKey,
  dateKeyToCalendarDate,
  PERIOD_PRESETS,
  todayKey,
  type DateRange,
  type PeriodPreset,
} from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { AmountField } from '@/shared/ui/amount-field'
import {
  BottomSheetContent,
  BottomSheetHeader,
  SHEET_BODY_CLASS,
  SHEET_FOOTER_CLASS,
  SHEET_TOGGLE_ITEM_CLASS,
} from '@/shared/ui/bottom-sheet'
import { Button } from '@/shared/ui/button'
import { Calendar, CalendarDayButton } from '@/shared/ui/calendar'
import { Sheet, SheetDescription, SheetFooter } from '@/shared/ui/sheet'
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group'

import { periodText, PRESET_LABEL } from '../model/condition-text'
import type { ListKind, ListOption } from '../model/list-kind'
import { ScopeStep } from './scope-step'
import {
  customPeriodError,
  defaultConditions,
  earliestFrom,
  latestTo,
  periodToRange,
  type ListConditions,
} from '../model/use-list-conditions'

type FilterSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  kind: ListKind
  applied: ListConditions
  merchantScope: MerchantScope | undefined
  onApply: (next: ListConditions) => void
}

/**
 * 필터 시트 하나(공용 바텀시트). 순서: 가맹점(고를 수 있을 때만) → 기간 → 상태 → 결제수단 → 금액, 하단 [초기화] [적용].
 * 시트 안 선택은 초안이고 [적용]을 눌러야 반영된다. 닫으면(X·바깥 탭·Esc·뒤로가기) 초안을 버린다
 * (닫히면 안쪽이 내려가고 다음에 열 때 적용값으로 새로 시작한다). [초기화]는 기본값으로만 되돌리고 시트는 닫지 않는다.
 */
export function FilterSheet({ open, onOpenChange, kind, applied, merchantScope, onApply }: FilterSheetProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <BottomSheetContent
        // 입력칸이 자동 포커스되면 키보드가 올라와 내용을 가린다. 제목에 포커스를 둔다.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          titleRef.current?.focus()
        }}
      >
        <FilterBody kind={kind} applied={applied} merchantScope={merchantScope} titleRef={titleRef} onApply={onApply} />
      </BottomSheetContent>
    </Sheet>
  )
}

type FilterBodyProps = Omit<FilterSheetProps, 'open' | 'onOpenChange'> & {
  titleRef: RefObject<HTMLHeadingElement | null>
}

type PeriodMode = PeriodPreset | 'custom'
const isPreset = (value: string): value is PeriodPreset => PERIOD_PRESETS.some((preset) => preset === value)

function FilterBody({ kind, applied, merchantScope, titleRef, onApply }: FilterBodyProps) {
  const t = useT()
  const [draft, setDraft] = useState<ListConditions>(applied)
  const [step, setStep] = useState<'conditions' | 'scope'>('conditions')
  const [amountTouched, setAmountTouched] = useState(false)

  // 단계가 바뀌면 누른 버튼이 사라지므로 새 단계의 제목으로 포커스를 옮긴다(스크린리더가 단계 전환을 알게).
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    titleRef.current?.focus()
  }, [step, titleRef])

  const selectable = merchantScope?.selectable ?? false
  const today = todayKey()
  const custom = draft.period.type === 'custom' ? draft.period : null
  const mode: PeriodMode = draft.period.type === 'preset' ? draft.period.preset : 'custom'
  const periodError = custom ? customPeriodError(custom, today) : undefined
  const amountInvalid = draft.min !== null && draft.max !== null && draft.min > draft.max
  const update = (next: Partial<ListConditions>) => setDraft((prev) => ({ ...prev, ...next }))

  // 가맹점 고르기는 시트를 겹쳐 열지 않고 같은 시트 안의 단계로 바꾼다(뒤로 버튼으로 조건 화면에 돌아옴).
  if (step === 'scope' && merchantScope) {
    return (
      <ScopeStep
        levels={merchantScope.levels}
        value={draft.scope}
        titleRef={titleRef}
        onBack={() => setStep('conditions')}
        onDone={(scope) => {
          update({ scope })
          setStep('conditions')
        }}
      />
    )
  }

  const scopeName = draft.scope?.name ?? t('txList.scope.all')

  return (
    <>
      <BottomSheetHeader title={t('txList.filter.sheetTitle')} titleProps={{ ref: titleRef, tabIndex: -1 }}>
        <SheetDescription className="sr-only">{t('txList.filter.sheetDescription')}</SheetDescription>
      </BottomSheetHeader>

      <div className={cn(SHEET_BODY_CLASS, 'gap-7 pt-1')}>
        {selectable && (
          <section className="flex flex-col gap-2">
            <h3 className="text-base font-bold">{t('txList.section.merchant')}</h3>
            <Button
              variant="secondary"
              className="h-auto min-h-14 w-full justify-between rounded-2xl px-4 py-3 text-left whitespace-normal"
              onClick={() => setStep('scope')}
              aria-label={t('txList.scope.pick', { name: scopeName })}
            >
              <span className="min-w-0 break-words">{scopeName}</span>
              <ChevronRight className="shrink-0 text-muted-foreground" aria-hidden />
            </Button>
          </section>
        )}

        <section className="flex flex-col gap-2">
          <h3 className="text-base font-bold">{t('txList.section.period')}</h3>
          <ToggleGroup
            type="single"
            spacing={2}
            aria-label={t('txList.section.period')}
            className="flex-wrap"
            value={mode}
            onValueChange={(value) => {
              // 빈 값(선택 해제)은 무시한다: 라디오처럼 늘 하나가 골라져 있다.
              if (!value) return
              if (isPreset(value)) {
                update({ period: { type: 'preset', preset: value } })
                return
              }
              // 직접 설정은 지금 보던 범위에서 시작한다.
              const current = periodToRange(draft.period)
              update({ period: { type: 'custom', ...current } })
            }}
          >
            {PERIOD_PRESETS.map((preset) => (
              <ToggleGroupItem key={preset} value={preset} className={SHEET_TOGGLE_ITEM_CLASS}>
                {t(PRESET_LABEL[preset])}
              </ToggleGroupItem>
            ))}
            <ToggleGroupItem value="custom" className={SHEET_TOGGLE_ITEM_CLASS}>
              {t('txList.period.custom')}
            </ToggleGroupItem>
          </ToggleGroup>
          {custom && (
            <CustomPeriodCalendar
              range={custom}
              today={today}
              error={periodError && t(periodError)}
              onChange={(range) => update({ period: { type: 'custom', ...range } })}
            />
          )}
          <p className="text-sm text-muted-foreground">{t('txList.period.help')}</p>
        </section>

        {kind.statuses.length > 0 && (
          <OptionSection
            title={t(kind.statusTitle)}
            options={kind.statuses}
            value={draft.status}
            onChange={(status) => update({ status })}
          />
        )}

        {kind.methods.length > 0 && (
          <OptionSection
            title={t('txList.section.method')}
            options={kind.methods}
            value={draft.method}
            onChange={(method) => update({ method })}
          />
        )}

        <section className="flex flex-col gap-3 pb-2">
          <h3 className="text-base font-bold">{t('txList.section.amount')}</h3>
          <AmountField
            label={t('txList.amount.min')}
            value={draft.min}
            onValueChange={(min) => update({ min })}
            onBlur={() => setAmountTouched(true)}
          />
          <AmountField
            label={t('txList.amount.max')}
            value={draft.max}
            onValueChange={(max) => update({ max })}
            onBlur={() => setAmountTouched(true)}
            hint={t('txList.amount.hint')}
            // 최소 > 최대는 칸에서 벗어날 때만 알린다(입력 중에는 띄우지 않음). 고치면 바로 사라진다.
            error={amountTouched && amountInvalid ? t('txList.amount.error') : undefined}
          />
        </section>
      </div>

      <SheetFooter className={cn(SHEET_FOOTER_CLASS, 'flex-row')}>
        {/* 초기화는 기본값으로만 되돌리고 시트는 닫지 않는다. */}
        <Button
          variant="secondary"
          size="lg"
          className="flex-1"
          onClick={() => {
            setDraft(defaultConditions(kind))
            setAmountTouched(false)
          }}
        >
          {t('txList.filter.reset')}
        </Button>
        <Button
          size="lg"
          className="flex-[2]"
          disabled={periodError !== undefined || amountInvalid}
          onClick={() => onApply(draft)}
        >
          {t('txList.filter.apply')}
        </Button>
      </SheetFooter>
    </>
  )
}

/**
 * 고른 날(범위 양 끝)은 ink 채움 + card 글자. 원본의 선택색 `primary`는 브랜드 빨강이라(빨강은 주 버튼·링크 전용)
 * 사용처에서 바꾼다. 원본 `CalendarDayButton`은 고치지 않고 className만 더한다(뒤 클래스가 이긴다).
 */
const DAY_SELECTED_CLASS =
  'data-[range-end=true]:bg-ink data-[range-end=true]:text-card data-[range-start=true]:bg-ink data-[range-start=true]:text-card data-[selected-single=true]:bg-ink data-[selected-single=true]:text-card text-base'

function InkDayButton({ className, ...props }: ComponentProps<typeof CalendarDayButton>) {
  return <CalendarDayButton className={cn(DAY_SELECTED_CLASS, className)} {...props} />
}

/**
 * 직접 설정: 같은 시트 안의 달력(범위 선택, 시트를 겹쳐 열지 않는다).
 * - 누르는 순서: 첫 날 → 끝 날. 첫 날을 누르면 그날 하루로 잡고, 끝 날을 고를 수 있는 칸만 남긴다(한 번에 최대 3개월).
 *   끝 날이 첫 날보다 앞이면 둘을 바꿔 잡는다. 다 고른 뒤 다시 누르면 새로 시작한다.
 * - 오늘 뒤는 고를 수 없고 다음 달로 넘어가지도 않는다. 과거는 막지 않는다.
 * - 칸 크기는 최대 44px, 좁은 화면·큰 글씨에서는 화면 폭(12vw)에 맞춰 줄어 가로로 넘치지 않는다.
 */
function CustomPeriodCalendar({
  range,
  today,
  error,
  onChange,
}: {
  range: DateRange
  today: string
  error: string | undefined
  onChange: (range: DateRange) => void
}) {
  const t = useT()
  const locale = useLocale()
  // 첫 날만 고르고 끝 날을 기다리는 중이면 그 날짜 키.
  const [anchor, setAnchor] = useState<string | null>(null)

  const pick = (day: string) => {
    if (anchor === null) {
      setAnchor(day)
      onChange({ from: day, to: day })
      return
    }
    setAnchor(null)
    onChange(day < anchor ? { from: day, to: anchor } : { from: anchor, to: day })
  }

  const todayDate = dateKeyToCalendarDate(today)
  const disabled = [
    { after: todayDate },
    ...(anchor === null
      ? []
      : [
          { before: dateKeyToCalendarDate(earliestFrom(anchor)) },
          { after: dateKeyToCalendarDate(latestTo(anchor, today)) },
        ]),
  ]

  return (
    <div className="flex flex-col gap-3 pt-2">
      <p className="text-base font-semibold tabular-nums" aria-live="polite">
        {periodText(t, locale, { type: 'custom', ...range })}
        {anchor !== null && (
          <span className="block text-sm font-normal text-muted-foreground">{t('txList.period.pickEnd')}</span>
        )}
      </p>
      <Calendar
        mode="range"
        locale={locale === 'ko' ? ko : enUS}
        selected={{ from: dateKeyToCalendarDate(range.from), to: dateKeyToCalendarDate(range.to) }}
        onSelect={(_, day) => pick(calendarDateToKey(day))}
        defaultMonth={dateKeyToCalendarDate(range.to)}
        endMonth={todayDate}
        disabled={disabled}
        showOutsideDays={false}
        components={{ DayButton: InkDayButton }}
        className="mx-auto bg-transparent p-0 [--cell-size:min(--spacing(11),12vw)]"
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

const ALL = '__all__'

/** 하나만 고르는 묶음(상태·결제수단). 앞에 "전체"를 붙인다. 칩처럼 떨어뜨려 줄바꿈한다(가로 스크롤 없음). */
function OptionSection({
  title,
  options,
  value,
  onChange,
}: {
  title: string
  options: readonly ListOption[]
  value: string | undefined
  onChange: (value: string | undefined) => void
}) {
  const t = useT()
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-base font-bold">{title}</h3>
      <ToggleGroup
        type="single"
        spacing={2}
        aria-label={title}
        className="flex-wrap"
        value={value ?? ALL}
        onValueChange={(next) => {
          if (next) onChange(next === ALL ? undefined : next)
        }}
      >
        {[{ value: ALL, label: 'txList.filter.all' as const }, ...options].map((option) => (
          <ToggleGroupItem key={option.value} value={option.value} className={SHEET_TOGGLE_ITEM_CLASS}>
            {t(option.label)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </section>
  )
}
