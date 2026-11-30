import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { ChevronRight, CircleAlert } from 'lucide-react'

import type { MerchantScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { PERIOD_PRESETS, type PeriodPreset } from '@/shared/lib/date'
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

import { periodText, PRESET_LABEL } from '../model/condition-text'
import type { ListKind, ListOption } from '../model/list-kind'
import { defaultConditions, periodToRange, type ListConditions } from '../model/use-list-conditions'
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
  const mode: PeriodMode = draft.period.type === 'preset' ? draft.period.preset : 'custom'
  const amountInvalid = draft.min !== null && draft.max !== null && draft.min > draft.max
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
              // 직접 설정은 값을 바로 바꾸지 않고 단계를 연다(아래 onClick). 빈 값(선택 해제)도 무시한다:
              // 라디오처럼 늘 하나가 골라져 있다.
              if (isPreset(value)) update({ period: { type: 'preset', preset: value } })
            }}
          >
            {PERIOD_PRESETS.map((preset) => (
              <ToggleGroupItem key={preset} value={preset} className={SHEET_TOGGLE_ITEM_CLASS}>
                {t(PRESET_LABEL[preset])}
              </ToggleGroupItem>
            ))}
            <ToggleGroupItem
              value="custom"
              className={cn(SHEET_TOGGLE_ITEM_CLASS, 'tabular-nums')}
              // 날짜를 보여 줄 때는 무엇을 하는 칩인지 이름에 함께 넣는다.
              aria-label={customRange === null ? undefined : t('txList.period.customApplied', { range: customRange })}
              onClick={() => setStep('period')}
            >
              {customRange ?? t('txList.period.custom')}
            </ToggleGroupItem>
          </ToggleGroup>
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

        <AmountRange
          min={draft.min}
          max={draft.max}
          invalid={amountInvalid}
          onMin={(min) => update({ min })}
          onMax={(max) => update({ max })}
        />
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
          onClick={() => setDraft(defaultConditions(kind))}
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
 * 줄바꿈은 화면 폭이 아니라 칸 폭으로 정한다: [최소 ~]과 [최대]가 각각 최소 9rem·8rem(flex-basis)에서 시작해 남는 폭을
 * 나눠 갖고(두 칸 폭이 같다), 한 줄에 안 들어가면 [최대]가 다음 줄로 내려가 한 줄을 다 쓴다. 물결은 최소 칸에 붙여 혼자
 * 줄에 남지 않게 한다. rem이라 글자가 커지면 같은 화면에서도 자연스럽게 쌓이고, 폰 기본 글자(344px 폭, 본문 296px
 * = 18.5rem ≥ 9 + 8 + 간격 0.5)에서는 한 줄이다. 큰 글씨(`large-text:`)에서는 폭과 무관하게 늘 위아래로 쌓는다:
 * 펼친 640 폭 + 1.79배는 rem으로 재면 폰보다 넓어(≈20.7rem) 폭 기준으로는 한 줄에 남고 칸이 120px로 좁아진다.
 * 키보드: 최소의 다음 키 → 최대로, 최대의 완료 키 → 키보드만 닫는다(적용은 사용자가 버튼으로).
 */
function AmountRange({ min, max, invalid, onMin, onMax }: AmountRangeProps) {
  const t = useT()
  const messageId = `${useId()}-amount-message`
  const maxRef = useRef<HTMLInputElement>(null)
  return (
    <fieldset className="flex min-w-0 flex-col gap-2 pb-2">
      <legend className="mb-2 text-base font-bold">{t('txList.section.amount')}</legend>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-[1_1_9rem] items-center gap-2 large-text:basis-full">
          <FilledAmountField
            className="min-w-0 flex-1"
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
          <span aria-hidden className="shrink-0 text-base text-muted-foreground">
            ~
          </span>
        </div>
        <FilledAmountField
          ref={maxRef}
          className="min-w-0 flex-[1_1_8rem] large-text:basis-full"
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
      <div id={messageId} aria-live="polite">
        {invalid ? (
          <p className="flex items-start gap-1.5 text-sm text-destructive">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t('txList.amount.error')}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{t('txList.amount.hint')}</p>
        )}
      </div>
    </fieldset>
  )
}
