import { useId, type Ref } from 'react'
import { CircleAlert } from 'lucide-react'

import { useT } from '@/shared/i18n'
import { formatNumber } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useLocale } from '@/shared/model/prefs-store'

type HeroAmountFieldProps = {
  ref?: Ref<HTMLInputElement>
  label: string
  value: number | null
  onValueChange: (value: number | null) => void
  onBlur?: () => void
  error?: string
}

/**
 * 큰 금액 입력(송금 화면처럼 금액이 화면의 주인공, 28 굵게). 공용 `AmountField`와 같은 규칙(숫자만, 천 단위 쉼표, 숫자 키패드)에
 * 글자 크기만 키웠다. 라벨은 늘 보이고, 큰 글씨에서는 `Amount size="hero"`와 같은 상한(화면 폭 9vw)으로 줄어 한 줄을 지킨다.
 * 오류는 밑줄·아이콘·글자로 함께 알린다(색만으로 알리지 않음, TextField와 같음).
 */
export function HeroAmountField({ ref, label, value, onValueChange, onBlur, error }: HeroAmountFieldProps) {
  const t = useT()
  const locale = useLocale()
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-muted-foreground">
        {label}
        <span className="sr-only">({t('amount.unit')})</span>
      </label>
      <div
        className={cn(
          'flex items-baseline gap-1 border-b-2 pb-2 transition-colors',
          error ? 'border-destructive' : 'border-input focus-within:border-ink',
        )}
      >
        <input
          ref={ref}
          id={id}
          type="text"
          inputMode="numeric"
          enterKeyHint="next"
          autoComplete="off"
          placeholder="0"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          value={value === null ? '' : formatNumber(value, locale)}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '')
            const next = digits === '' ? null : Number(digits)
            if (next === null || next <= Number.MAX_SAFE_INTEGER) onValueChange(next)
          }}
          onBlur={onBlur}
          className="min-w-0 flex-1 bg-transparent text-[length:min(var(--text-3xl),9vw)] leading-[1.25] font-bold tracking-tight tabular-nums outline-none placeholder:text-muted-foreground/60"
        />
        <span aria-hidden className="text-[length:min(var(--text-2xl),7vw)] leading-[1.25] font-bold">
          {t('amount.unit')}
        </span>
      </div>
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  )
}
