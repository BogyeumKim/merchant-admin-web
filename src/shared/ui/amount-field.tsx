import { useId, type Ref } from 'react'
import { CircleAlert } from 'lucide-react'
import { NumericFormat, type NumberFormatValues } from 'react-number-format'

import { useT } from '@/shared/i18n'
import { formatNumber } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'

import { FilledTextField, TextField, type TextFieldProps } from './text-field'

type AmountValueProps = {
  /** 원 단위 정수. 비어 있으면 `null`. */
  value: number | null
  onValueChange: (value: number | null) => void
  /** 이보다 큰 값은 입력되지 않는다(초과 안내는 화면이 `error`로). 기본: 안전한 정수 최대. */
  max?: number
}

type AmountFieldProps = Omit<TextFieldProps, 'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode' | 'suffix'> &
  AmountValueProps

/**
 * 금액 입력 규칙(세 입력 모양이 같이 쓴다). `react-number-format`의 `NumericFormat`이 쉼표를 넣고 빼면서 커서 자리를
 * 지켜 준다(중간에 넣기·지우기, "1,234원" 같은 붙여넣기). 정수만(소수점 없음), 음수 없음, 상한(`max`)을 넘는 입력은 받지 않는다.
 * 천 단위 구분은 한국어·영어 모두 쉼표다. 숫자 키패드(`inputMode="numeric"`).
 */
function amountFormatProps({ value, onValueChange, max = Number.MAX_SAFE_INTEGER }: AmountValueProps) {
  return {
    value: value ?? '',
    thousandSeparator: ',',
    decimalScale: 0,
    allowNegative: false,
    isAllowed: ({ floatValue }: NumberFormatValues) => floatValue === undefined || floatValue <= max,
    onValueChange: ({ floatValue }: NumberFormatValues) => onValueChange(floatValue ?? null),
    type: 'text' as const,
    inputMode: 'numeric' as const,
    autoComplete: 'off',
  }
}

/**
 * `NumericFormat`의 `customInput`으로 넘기는 칸. `suffix`는 `NumericFormat`이 값 뒤에 붙이는 글자로 가로채므로
 * 단위("원")는 `unit`으로 받아 칸 오른쪽 고정 글자(`suffix`)로 옮긴다.
 */
type UnitFieldProps = Omit<TextFieldProps, 'suffix'> & { unit: string }
const UnitTextField = ({ unit, ...props }: UnitFieldProps) => <TextField {...props} suffix={unit} />
const UnitFilledTextField = ({ unit, ...props }: UnitFieldProps) => <FilledTextField {...props} suffix={unit} />

/**
 * 기본 키는 완료(`enterKeyHint="done"`). 칸이 둘 이상이면 화면이 앞 칸에 "next"를 넘긴다(넘긴 값이 이긴다).
 */
function AmountInput({
  as,
  value,
  onValueChange,
  max,
  ref,
  className,
  ...props
}: AmountFieldProps & { as: typeof UnitTextField }) {
  const t = useT()
  return (
    <NumericFormat<UnitFieldProps>
      enterKeyHint="done"
      {...props}
      {...amountFormatProps({ value, onValueChange, max })}
      getInputRef={ref}
      className={cn('tabular-nums', className)}
      unit={t('amount.unit')}
      customInput={as}
    />
  )
}

/** 금액 입력(테두리형 `TextField`). */
export function AmountField(props: AmountFieldProps) {
  return <AmountInput {...props} as={UnitTextField} />
}

/** 금액 입력(채움형 `FilledTextField`). 필터 시트의 [최소 ~ 최대] 한 줄처럼 두 칸을 나란히 둘 때. */
export function FilledAmountField(props: AmountFieldProps) {
  return <AmountInput {...props} as={UnitFilledTextField} />
}

/**
 * 입력 중인 금액 글자 폭(em). 공용 `Amount size="hero"`와 같은 넉넉한 실측값(숫자 0.64, 쉼표 0.26, 그 밖 1)을 쓴다.
 * 뒤에 붙는 단위("원", 2xl = 3xl의 6/7)와 사이 간격 몫으로 1.1em을 더한다. 빈 칸이면 자리 글자 "0".
 */
function inputWidthEm(text: string): number {
  let em = 1.1
  for (const char of text || '0') em += /[0-9]/.test(char) ? 0.64 : char === ',' ? 0.26 : 1
  return em
}

type HeroAmountFieldProps = AmountValueProps & {
  ref?: Ref<HTMLInputElement>
  label: string
  onBlur?: () => void
  error?: string
}

/**
 * 큰 금액 입력(송금 화면처럼 금액이 화면의 주인공, 28 굵게). `AmountField`와 같은 입력 규칙에 글자 크기만 키웠다.
 * 라벨은 늘 보이고, 오류는 밑줄·아이콘·글자로 함께 알린다(색만으로 알리지 않음, TextField와 같음).
 * 포커스는 밑줄이 ink로 바뀌는 것으로 알린다(`data-focus-indicator="underline"`: 입력칸 공통 사각 링을 그리지 않음, `index.css`).
 *
 * 글자 크기: `min(3xl, 칸 폭(cqi) ÷ 지금 입력한 글자 폭)`. 칸 폭은 입력 줄(`@container`)로 잰다.
 * 표시용 `Amount size="hero"`는 넘치면 다음 줄로 넘기지만, `<input>`은 줄바꿈할 수 없어 여기만 칸에 맞춰 줄인다.
 * 입력칸은 값이 바뀌므로 입력한 글자 수로 다시 계산한다: 짧은 금액은 늘 3xl, 자릿수가 늘어 칸이 모자랄 때만 줄어든다
 * (예전 상한 `min(3xl, 9vw)`는 큰 글씨에서 늘 본문 크기로 묶이고, 긴 금액은 칸 밖으로 밀려 앞자리가 가려졌다).
 * 단위 "원"은 금액의 6/7 크기(2xl : 3xl)로 함께 줄어든다.
 */
export function HeroAmountField({ ref, label, value, onValueChange, max, onBlur, error }: HeroAmountFieldProps) {
  const t = useT()
  const locale = useLocale()
  const id = useId()
  const errorId = `${id}-error`
  const fontSize = `min(var(--text-3xl), ${(100 / inputWidthEm(value === null ? '' : formatNumber(value, locale))).toFixed(2)}cqi)`

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-muted-foreground">
        {label}
        <span className="sr-only">({t('amount.unit')})</span>
      </label>
      {/* 칸 폭을 재는 바깥(`@container`)과 그 폭에 맞춘 글자 크기를 받는 안쪽 줄: 요소는 자기 자신을 컨테이너로 잴 수 없다. */}
      <div className="@container">
        <div
          style={{ fontSize }}
          data-focus-indicator="underline"
          className={cn(
            'flex items-baseline gap-1 border-b-2 pb-2 transition-colors',
            error ? 'border-destructive' : 'border-input focus-within:border-ink',
          )}
        >
          {/* 누르는 높이 44 이상(min-h-11): 28 글자 줄(35)만이면 칸 위아래를 눌러도 입력으로 가지 않았다. */}
          <NumericFormat
            {...amountFormatProps({ value, onValueChange, max })}
            getInputRef={ref}
            id={id}
            enterKeyHint="next"
            placeholder="0"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onBlur={onBlur}
            className="min-h-11 min-w-0 flex-1 bg-transparent text-[length:inherit] leading-[1.25] font-bold tracking-tight tabular-nums outline-none placeholder:text-muted-foreground/60"
          />
          <span aria-hidden className="text-[0.857em] leading-[1.25] font-bold">
            {t('amount.unit')}
          </span>
        </div>
      </div>
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-sm text-destructive">
          <CircleAlert className="size-4 h-text-line shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  )
}
