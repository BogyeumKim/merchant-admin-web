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
 * 입력 중인 금액 글자 폭(em). 공용 `Amount size="hero"`와 같은 넉넉한 실측값(숫자 0.64, 쉼표 0.26, 그 밖 1)을 쓴다.
 * 뒤에 붙는 단위("원", 2xl = 3xl의 6/7)와 사이 간격 몫으로 1.1em을 더한다. 빈 칸이면 자리 글자 "0".
 */
function inputWidthEm(text: string): number {
  let em = 1.1
  for (const char of text || '0') em += /[0-9]/.test(char) ? 0.64 : char === ',' ? 0.26 : 1
  return em
}

/**
 * 큰 금액 입력(송금 화면처럼 금액이 화면의 주인공, 28 굵게). 공용 `AmountField`와 같은 규칙(숫자만, 천 단위 쉼표, 숫자 키패드)에
 * 글자 크기만 키웠다. 라벨은 늘 보이고, 오류는 밑줄·아이콘·글자로 함께 알린다(색만으로 알리지 않음, TextField와 같음).
 *
 * 글자 크기: `min(3xl, 칸 폭(cqi) ÷ 지금 입력한 글자 폭)`. 칸 폭은 입력 줄(`@container`)로 잰다.
 * 표시용 `Amount size="hero"`는 넘치면 다음 줄로 넘기지만, `<input>`은 줄바꿈할 수 없어 여기만 칸에 맞춰 줄인다.
 * 입력칸은 값이 바뀌므로 입력한 글자 수로 다시 계산한다: 짧은 금액은 늘 3xl, 자릿수가 늘어 칸이 모자랄 때만 줄어든다
 * (예전 상한 `min(3xl, 9vw)`는 큰 글씨에서 늘 본문 크기로 묶이고, 긴 금액은 칸 밖으로 밀려 앞자리가 가려졌다).
 * 단위 "원"은 금액의 6/7 크기(2xl : 3xl)로 함께 줄어든다.
 */
export function HeroAmountField({ ref, label, value, onValueChange, onBlur, error }: HeroAmountFieldProps) {
  const t = useT()
  const locale = useLocale()
  const id = useId()
  const errorId = `${id}-error`
  const text = value === null ? '' : formatNumber(value, locale)
  const fontSize = `min(var(--text-3xl), ${(100 / inputWidthEm(text)).toFixed(2)}cqi)`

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
            value={text}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, '')
              const next = digits === '' ? null : Number(digits)
              if (next === null || next <= Number.MAX_SAFE_INTEGER) onValueChange(next)
            }}
            onBlur={onBlur}
            className="min-w-0 flex-1 bg-transparent text-[length:inherit] leading-[1.25] font-bold tracking-tight tabular-nums outline-none placeholder:text-muted-foreground/60"
          />
          <span aria-hidden className="text-[0.857em] leading-[1.25] font-bold">
            {t('amount.unit')}
          </span>
        </div>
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
