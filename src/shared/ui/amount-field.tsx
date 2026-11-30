import type { ChangeEvent } from 'react'

import { useT } from '@/shared/i18n'
import { formatNumber } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'

import { FilledTextField, TextField, type TextFieldProps } from './text-field'

type AmountFieldProps = Omit<
  TextFieldProps,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode' | 'suffix'
> & {
  /** 원 단위 정수. 비어 있으면 `null`. */
  value: number | null
  onValueChange: (value: number | null) => void
  /** 이보다 큰 값은 입력되지 않는다(초과 안내는 화면이 `error`로). 기본: 안전한 정수 최대. */
  max?: number
}

/**
 * 금액 입력 로직(두 입력 모양이 같이 쓴다): 숫자만 받아 천 단위 쉼표로 보여주고 오른쪽에 단위("원")를 둔다.
 * 숫자 키패드(`inputMode="numeric"`). 쉼표를 다시 넣으면서 커서가 끝으로 가지만, 금액은 보통 끝에서 입력·삭제하므로 받아들인다.
 * 기본 키는 완료(`enterKeyHint="done"`). 칸이 둘 이상이면 화면이 앞 칸에 "next"를 넘긴다(넘긴 값이 이긴다).
 */
function useAmountFieldProps({ value, onValueChange, max = Number.MAX_SAFE_INTEGER, ...props }: AmountFieldProps) {
  const t = useT()
  const locale = useLocale()
  return {
    enterKeyHint: 'done' as const,
    ...props,
    className: cn('tabular-nums', props.className),
    type: 'text',
    inputMode: 'numeric' as const,
    autoComplete: 'off',
    value: value === null ? '' : formatNumber(value, locale),
    suffix: t('amount.unit'),
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const digits = event.target.value.replace(/\D/g, '')
      if (digits === '') {
        onValueChange(null)
        return
      }
      const next = Number(digits)
      if (next <= max) onValueChange(next)
    },
  }
}

/** 금액 입력(테두리형 `TextField`). */
export function AmountField(props: AmountFieldProps) {
  return <TextField {...useAmountFieldProps(props)} />
}

/** 금액 입력(채움형 `FilledTextField`). 필터 시트의 [최소 ~ 최대] 한 줄처럼 두 칸을 나란히 둘 때. */
export function FilledAmountField(props: AmountFieldProps) {
  return <FilledTextField {...useAmountFieldProps(props)} />
}
