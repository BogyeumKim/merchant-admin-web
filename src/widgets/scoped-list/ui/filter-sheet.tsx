import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { CalendarLtr24Regular } from '@fluentui/react-icons/headless/svg/calendar-ltr'
import { ChevronRight24Regular } from '@fluentui/react-icons/headless/svg/chevron-right'
import { ErrorCircle24Regular } from '@fluentui/react-icons/headless/svg/error-circle'

import type { MerchantScope } from '@/entities/merchant'
import { SORT_ORDERS } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { monthKeyOf, PERIOD_PRESETS, type PeriodPreset } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'
import { FilledAmountField } from '@/shared/ui/amount-field'
import {
  BottomSheetContent,
  BottomSheetHeader,
  SHEET_BODY_CLASS,
  SHEET_FOOTER_CLASS,
  SHEET_TOGGLE_ITEM_CLASS,
} from '@/shared/ui/bottom-sheet'
import { Button } from '@/shared/ui/button'
import { Sheet, SheetDescription, SheetFooter } from '@/shared/ui/sheet'
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group'
import { ToolIcon } from '@/shared/ui/tool-icon'

import { periodText, PRESET_LABEL, SORT_LABEL } from '../model/condition-text'
import type { ListKind, ListOption } from '../model/list-kind'
import { periodToRange, resetConditions, type ListConditions } from '../model/use-list-conditions'
import { PeriodStep } from './period-step'
import { ScopeStep } from './scope-step'

type FilterSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  kind: ListKind
  applied: ListConditions
  merchantScope: MerchantScope | undefined
  onApply: (next: ListConditions) => void
}

/**
 * 조회 조건 시트 하나(SOL "조회 조건 설정"). 순서: 가맹점(고를 수 있을 때만) → 기간 → 상태(여러 개, 탭으로 고르는 목록은 빼고) → 결제수단
 * → 정렬(고를 수 있을 때만) → 금액(받는 목록만, `amountRange`),
 * 하단 고정 [초기화](회색) [조회](주 버튼). 선택지는 칩이 아니라 같은 너비 상자 격자다(SOL 유형·정렬).
 * 시트 안 선택은 초안이고 [조회]를 눌러야 반영된다(조건이 여럿이라 고르는 즉시 닫지 않는다). 닫으면(X·바깥 탭·Esc·뒤로가기) 초안을 버린다
 * (닫히면 안쪽이 내려가고 다음에 열 때 적용값으로 새로 시작한다). [초기화]는 기본값으로만 되돌리고 시트는 닫지 않는다.
 */
export function FilterSheet({ open, onOpenChange, kind, applied, merchantScope, onApply }: FilterSheetProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <BottomSheetContent>
        <FilterBody kind={kind} applied={applied} merchantScope={merchantScope} titleRef={titleRef} onApply={onApply} />
      </BottomSheetContent>
    </Sheet>
  )
}

type FilterBodyProps = Omit<FilterSheetProps, 'open' | 'onOpenChange'> & {
  titleRef: RefObject<HTMLHeadingElement | null>
}

type PeriodMode = PeriodPreset | 'monthly' | 'custom'
const isPreset = (value: string): value is PeriodPreset => PERIOD_PRESETS.some((preset) => preset === value)

function FilterBody({ kind, applied, merchantScope, titleRef, onApply }: FilterBodyProps) {
  const t = useT()
  const [draft, setDraft] = useState<ListConditions>(applied)
  const [step, setStep] = useState<'conditions' | 'scope' | 'period'>('conditions')

  // 단계가 바뀌면 누른 버튼이 사라지므로 새 단계의 제목으로 포커스를 옮긴다(스크린리더가 단계 전환을 알게).
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    titleRef.current?.focus()
  }, [step, titleRef])

  const locale = useLocale()
  const selectable = merchantScope?.selectable ?? false
  // 토글 값: 프리셋 `month`(1개월)와 겹치지 않게 달 보기는 `monthly`로 둔다.
  const mode: PeriodMode =
    draft.period.type === 'preset' ? draft.period.preset : draft.period.type === 'month' ? 'monthly' : 'custom'
  // 월별 목록은 프리셋 대신 [월별] 한 칸(SOL "월별 | 기간별"). 프리셋은 오늘에서 끝나 앞으로 올 입금 예정을 놓친다.
  const quickModes: readonly (PeriodPreset | 'monthly')[] = kind.monthly ? ['monthly'] : PERIOD_PRESETS
  const amountInvalid = kind.amountRange === true && draft.min !== null && draft.max !== null && draft.min > draft.max
  const update = (next: Partial<ListConditions>) => setDraft((prev) => ({ ...prev, ...next }))

  // 가맹점 고르기·기간 직접 설정은 시트를 겹쳐 열지 않고 같은 시트 안의 단계로 바꾼다(뒤로 버튼으로 조건 화면에 돌아옴).
  // 앱 뒤로가기(`nav.back`)는 두 단계 모두 시트 전체를 닫는다(`closeOpenBottomSheet`, 초안 버림).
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

  if (step === 'period') {
    return (
      <PeriodStep
        initial={periodToRange(draft.period)}
        titleRef={titleRef}
        onBack={() => setStep('conditions')}
        onDone={(range) => {
          update({ period: { type: 'custom', ...range } })
          setStep('conditions')
        }}
      />
    )
  }

  const scopeName = draft.scope?.name ?? t('txList.scope.all')
  // 직접 설정 기간이 들어 있으면 칩이 그 날짜("11.01 ~ 11.30")를 보여 준다.
  const customRange = draft.period.type === 'custom' ? periodText(t, locale, draft.period) : null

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
              <ToolIcon icon={ChevronRight24Regular} className="text-muted-foreground" />
            </Button>
          </section>
        )}

        <section className="flex flex-col gap-2">
          <h3 className="text-base font-bold">{t('txList.section.period')}</h3>
          {/*
            프리셋 4칸(오늘·1주일·1개월·3개월) + 아래 줄 전체 폭 [직접 설정](SOL 기간별: 프리셋 + 시작일–종료일).
            월별 목록은 [월별] 한 칸 + [직접 설정]. 칸 수는 rem 최소 폭으로만 정한다: 폰 기본 글자는 4칸, 큰 글씨는 2칸.
          */}
          <ToggleGroup
            type="single"
            spacing={2}
            aria-label={t('txList.section.period')}
            className={cn(GRID_CLASS, 'grid-cols-[repeat(auto-fill,minmax(min(100%,4.25rem),1fr))]')}
            value={mode}
            onValueChange={(value) => {
              // 직접 설정은 값을 바로 바꾸지 않고 단계를 연다(아래 onClick). 빈 값(선택 해제)도 무시한다:
              // 라디오처럼 늘 하나가 골라져 있다.
              if (isPreset(value)) update({ period: { type: 'preset', preset: value } })
              // 월별로 돌아오면 직접 설정 기간의 끝 날이 든 달부터 본다(달은 화면의 ◀ ▶로 넘긴다).
              if (value === 'monthly')
                update({ period: { type: 'month', month: monthKeyOf(periodToRange(draft.period).to) } })
            }}
          >
            {quickModes.map((value) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className={cn(GRID_ITEM_CLASS, value === 'monthly' && 'col-span-full')}
              >
                {t(value === 'monthly' ? 'txList.period.monthly' : PRESET_LABEL[value])}
              </ToggleGroupItem>
            ))}
            <ToggleGroupItem
              value="custom"
              className={cn(GRID_ITEM_CLASS, 'col-span-full gap-2 tabular-nums')}
              // 날짜를 보여 줄 때는 무엇을 하는 칸인지 이름에 함께 넣는다.
              aria-label={customRange === null ? undefined : t('txList.period.customApplied', { range: customRange })}
              onClick={() => setStep('period')}
            >
              <ToolIcon icon={CalendarLtr24Regular} />
              {customRange ?? t('txList.period.custom')}
            </ToggleGroupItem>
          </ToggleGroup>
          <p className="text-sm text-muted-foreground">
            {t(kind.monthly ? 'txList.period.monthlyHelp' : 'txList.period.help')}
          </p>
        </section>

        {/* 상태를 화면 탭으로 고르는 목록은 시트에 상태 묶음을 두지 않는다(같은 조건을 두 곳에서 고르지 않게). */}
        {kind.statuses.length > 0 && !kind.statusInTabs && (
          <MultiOptionSection
            title={t(kind.statusTitle)}
            options={kind.statuses}
            value={draft.statuses}
            onChange={(statuses) => update({ statuses })}
          />
        )}

        {kind.methods.length > 0 && (
          <OptionSection
            title={t(kind.methodTitle ?? 'txList.section.method')}
            options={kind.methods}
            value={draft.method}
            onChange={(method) => update({ method })}
          />
        )}

        {kind.sortable && (
          <section className="flex flex-col gap-2">
            <h3 className="text-base font-bold">{t('txList.section.sort')}</h3>
            <ToggleGroup
              type="single"
              spacing={2}
              aria-label={t('txList.section.sort')}
              className={cn(GRID_CLASS, 'grid-cols-2')}
              value={draft.sort}
              onValueChange={(next) => {
                const sort = SORT_ORDERS.find((value) => value === next)
                if (sort) update({ sort })
              }}
            >
              {SORT_ORDERS.map((sort) => (
                <ToggleGroupItem key={sort} value={sort} className={GRID_ITEM_CLASS}>
                  {t(SORT_LABEL[sort])}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </section>
        )}

        {kind.amountRange && (
          <AmountRange
            min={draft.min}
            max={draft.max}
            invalid={amountInvalid}
            onMin={(min) => update({ min })}
            onMax={(max) => update({ max })}
          />
        )}
      </div>

      {/*
        [초기화][적용]은 늘 한 줄(1:2). 두 줄로 쌓으면 큰 글씨에서 버튼 줄이 시트의 절반을 차지해(344px·175%에서 267px)
        키보드를 띄웠을 때 본문이 남지 않는다. 칸 최소 폭은 글자 폭(1fr의 자동 최소)이라 좁으면 [초기화] 칸이 글자만큼 넓어지고,
        좌우 여백을 줄여(px-3) 344px·175%에서도 한 줄에 들어간다. 그보다 좁으면 버튼 안에서 줄바꿈한다(높이 고정 없음).
      */}
      <SheetFooter className={cn(SHEET_FOOTER_CLASS, 'grid grid-cols-[1fr_2fr]')}>
        {/* 초기화는 기본값으로만 되돌리고 시트는 닫지 않는다. */}
        <Button
          variant="secondary"
          size="lg"
          className={FOOTER_BUTTON_CLASS}
          onClick={() => setDraft(resetConditions(kind, draft))}
        >
          {t('txList.filter.reset')}
        </Button>
        <Button size="lg" className={FOOTER_BUTTON_CLASS} disabled={amountInvalid} onClick={() => onApply(draft)}>
          {t('txList.filter.apply')}
        </Button>
      </SheetFooter>
    </>
  )
}

/** 하단 두 버튼: 좌우 여백을 줄이고 글자가 넘치면 버튼 안에서 줄바꿈(높이는 내용대로). */
const FOOTER_BUTTON_CLASS = 'h-auto px-3 whitespace-normal'

/**
 * 선택지 격자(SOL 유형·정렬 상자): 같은 너비 칸, 칸 수는 rem 최소 폭으로만 정한다(큰 글씨면 칸이 줄어든다).
 * 원본 ToggleGroup의 `w-fit flex`를 격자로 바꾼다(원본 파일은 고치지 않는다).
 */
const GRID_CLASS = 'grid w-full items-stretch'
/** 격자 칸: 시트 토글 모양(회색 면, 고르면 ink 채움)을 알약 대신 둥근 상자로. 긴 이름은 칸 안에서 줄바꿈한다. */
const GRID_ITEM_CLASS = cn(SHEET_TOGGLE_ITEM_CLASS, 'w-full rounded-xl px-2 text-center')

const ALL = '__all__'

/** 하나만 고르는 묶음(결제수단). 앞에 "전체"를 붙인다. 같은 너비 상자 격자(가로 스크롤 없음, 긴 이름은 상자 안에서 줄바꿈). */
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
        className={cn(GRID_CLASS, 'grid-cols-[repeat(auto-fill,minmax(min(100%,6rem),1fr))]')}
        value={value ?? ALL}
        onValueChange={(next) => {
          if (next) onChange(next === ALL ? undefined : next)
        }}
      >
        {[{ value: ALL, label: 'txList.filter.all' as const }, ...options].map((option) => (
          <ToggleGroupItem key={option.value} value={option.value} className={GRID_ITEM_CLASS}>
            {t(option.label)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </section>
  )
}

/**
 * 여러 개 고르는 묶음(상태). "전체" 칸은 두지 않는다: 아무것도 고르지 않으면 전체라 "전체"와 다른 칸이 함께 켜지는 모순이 없다
 * (사용자 결정, 거래내역 필터 시안 A). 칸은 선택지 순서로 돌려준다(주소·요약 줄이 늘 같은 순서). 아래 한 줄로 규칙을 알린다.
 */
function MultiOptionSection({
  title,
  options,
  value,
  onChange,
}: {
  title: string
  options: readonly ListOption[]
  value: readonly string[]
  onChange: (value: string[]) => void
}) {
  const t = useT()
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-base font-bold">{title}</h3>
      <ToggleGroup
        type="multiple"
        spacing={2}
        aria-label={title}
        className={cn(GRID_CLASS, 'grid-cols-[repeat(auto-fill,minmax(min(100%,6rem),1fr))]')}
        value={[...value]}
        onValueChange={(next) => onChange(options.map((option) => option.value).filter((item) => next.includes(item)))}
      >
        {options.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value} className={GRID_ITEM_CLASS}>
            {t(option.label)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="text-sm text-muted-foreground">{t('txList.filter.multiHelp')}</p>
    </section>
  )
}

type AmountRangeProps = {
  min: number | null
  max: number | null
  /** 최소 > 최대 */
  invalid: boolean
  onMin: (value: number | null) => void
  onMax: (value: number | null) => void
}

/**
 * 금액: `<fieldset>` + 제목 하나, [최소 ___원] ~ [최대 ___원] 한 줄(채움형 칸). 도움말·오류는 줄 아래에 한 번만 두고
 * 두 칸이 같이 가리킨다(`aria-describedby`). 최소 > 최대면 입력 중에도 바로 이유를 보여 준다: [적용]이 왜 꺼졌는지
 * 보이게(칸에서 벗어나야 보이면 꺼진 버튼만 남는다).
 * 한 줄은 줄 폭(컨테이너, rem)이 17rem 이상일 때만. 17rem은 칸 최소 폭에서 나온 값이다:
 * 칸 = (줄 폭 − 물결·간격 약 1.6rem) / 2 ≥ 7.7rem(100%에서 123px). rem이라 글자가 커지면 같은 화면에서도 쌓이고,
 * 폰 기본 글자(344px 폭, 본문 296px = 18.5rem)에서는 한 줄(칸 134px). 쌓이면 물결은 숨긴다(칸 안 라벨 "최소·최대"가 범위를 알려 준다).
 * 키보드: 최소의 다음 키 → 최대로, 최대의 완료 키 → 키보드만 닫는다(적용은 사용자가 버튼으로).
 */
function AmountRange({ min, max, invalid, onMin, onMax }: AmountRangeProps) {
  const t = useT()
  const messageId = `${useId()}-amount-message`
  const maxRef = useRef<HTMLInputElement>(null)
  return (
    <fieldset className="flex min-w-0 flex-col gap-2 pb-2">
      <legend className="mb-2 text-base font-bold">{t('txList.section.amount')}</legend>
      <div className="@container">
        <div className="grid gap-2 @min-[17rem]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[17rem]:items-center">
          <FilledAmountField
            label={t('txList.amount.minShort')}
            aria-label={t('txList.amount.min')}
            aria-describedby={messageId}
            value={min}
            onValueChange={onMin}
            enterKeyHint="next"
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              maxRef.current?.focus()
            }}
          />
          <span aria-hidden className="hidden text-base text-muted-foreground @min-[17rem]:block">
            ~
          </span>
          <FilledAmountField
            ref={maxRef}
            label={t('txList.amount.maxShort')}
            aria-label={t('txList.amount.max')}
            aria-describedby={messageId}
            value={max}
            onValueChange={onMax}
            aria-invalid={invalid || undefined}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              event.currentTarget.blur()
            }}
          />
        </div>
      </div>
      <div id={messageId} aria-live="polite">
        {invalid ? (
          <p className="flex items-start gap-1.5 text-sm text-destructive">
            <ErrorCircle24Regular className="size-icon-16 h-text-line shrink-0" aria-hidden />
            {t('txList.amount.error')}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{t('txList.amount.hint')}</p>
        )}
      </div>
    </fieldset>
  )
}
