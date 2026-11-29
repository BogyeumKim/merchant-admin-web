import { useEffect, useRef, useState, type RefObject } from 'react'
import { ChevronRight } from 'lucide-react'

import type { MerchantScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { PERIOD_PRESETS, todayKey, type PeriodPreset } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { AmountField } from '@/shared/ui/amount-field'
import {
  BottomSheetContent,
  BottomSheetHeader,
  SHEET_BODY_CLASS,
  SHEET_FOOTER_CLASS,
  SHEET_TOGGLE_ITEM_CLASS,
} from '@/shared/ui/bottom-sheet'
import { Button } from '@/shared/ui/button'
import { Sheet, SheetDescription, SheetFooter } from '@/shared/ui/sheet'
import { TextField } from '@/shared/ui/text-field'
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group'

import { PRESET_LABEL } from './condition-text'
import type { ListKind, ListOption } from './list-kinds'
import { ScopeStep } from './scope-step'
import {
  customPeriodError,
  DEFAULT_CONDITIONS,
  earliestFrom,
  latestTo,
  periodToRange,
  type ListConditions,
} from './use-list-conditions'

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
            <div className="flex flex-col gap-3 pt-2">
              {/*
                고를 수 있는 날짜를 칸의 min·max로 미리 줄인다(오류보다 예방): 미래 불가, 한 번에 최대 3개월, 과거는 막지 않음.
                직접 타이핑한 값은 문구로 알리고 [적용]을 막는다.
              */}
              <TextField
                label={t('txList.period.from')}
                type="date"
                min={earliestFrom(custom.to)}
                max={custom.to}
                value={custom.from}
                onChange={(event) => {
                  if (event.target.value) update({ period: { ...custom, from: event.target.value } })
                }}
              />
              <TextField
                label={t('txList.period.to')}
                type="date"
                min={custom.from}
                max={latestTo(custom.from, today)}
                value={custom.to}
                onChange={(event) => {
                  if (event.target.value) update({ period: { ...custom, to: event.target.value } })
                }}
                error={periodError && t(periodError)}
              />
            </div>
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
            setDraft(DEFAULT_CONDITIONS)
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
