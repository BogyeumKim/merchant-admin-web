import { useId, type ComponentProps, type ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

export type TextFieldProps = Omit<ComponentProps<'input'>, 'size' | 'id'> & {
  /** 입력란 위에 늘 보이는 라벨(placeholder로 대신하지 않는다). */
  label: string
  /** 라벨 아래 도움말(오류가 있으면 숨김). */
  hint?: string
  /** 오류 문구. 있으면 테두리·아이콘·글자로 함께 표시한다(색만으로 알리지 않음, 앱 FormAlert 규칙). */
  error?: string
  /** 입력란 오른쪽 고정 글자(예: "원"). */
  suffix?: ReactNode
  /**
   * 모양. `outlined`(기본): 칸 위에 라벨, 테두리 칸. `filled`: 테두리 없는 회색 채움 칸 안 위에 작은 라벨
   * (필터 시트의 금액 범위처럼 두 칸을 한 줄에 둘 때. 칸 전체가 라벨이라 어디를 눌러도 입력으로 간다).
   */
  variant?: 'outlined' | 'filled'
  /**
   * 문구 없이 오류 모양만(빨간 안쪽 테두리 + `aria-invalid`). 여러 칸이 오류 문구 하나를 같이 쓸 때 켜고,
   * 그 문구는 `aria-describedby`로 잇는다.
   */
  invalid?: boolean
  className?: string
}

/**
 * 라벨형 입력(`variant`로 테두리형·채움형). 글자 16px(iOS 확대 방지), 높이는 최소 48px. 채움은 field, 테두리는 fieldBorder(바깥 대비 3:1).
 * field 위에 빨간(action 계열) 글자를 두지 않는다(대비 4.47).
 */
export function TextField({
  label,
  hint,
  error,
  suffix,
  variant = 'outlined',
  invalid = false,
  className,
  ...inputProps
}: TextFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = error ? errorId : hint ? hintId : undefined
  const hasError = Boolean(error) || invalid

  const message = error ? (
    <p id={errorId} className="flex items-start gap-1.5 text-sm text-destructive">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      {error}
    </p>
  ) : (
    hint && (
      <p id={hintId} className="text-sm text-muted-foreground">
        {hint}
      </p>
    )
  )

  if (variant === 'filled') {
    return (
      <div className={cn('flex min-w-0 flex-col gap-2', className)}>
        {/*
          칸 전체를 label로 둔다(작은 라벨·값·단위 어디를 눌러도 입력으로 간다). 입력이 이 칸의 바로 아래 자식이라
          포커스 링(ink 2px, 오프셋 2px)은 `index.css`의 입력칸 규칙이 칸 둘레에 그린다.
          오류는 색만이 아니라 아래 문구(이 칸의 `error` 또는 화면이 둔 공용 문구)로 함께 알린다.
        */}
        <label
          htmlFor={id}
          className={cn(
            'grid min-h-12 min-w-0 cursor-text grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 rounded-2xl bg-secondary px-4 py-2',
            hasError && 'inset-ring-2 inset-ring-destructive',
          )}
        >
          <span className="col-start-1 row-start-1 text-xs text-muted-foreground">{label}</span>
          <input
            id={id}
            aria-invalid={hasError || undefined}
            aria-describedby={describedBy}
            className="col-start-1 row-start-2 w-full min-w-0 bg-transparent text-base font-semibold outline-none placeholder:font-normal placeholder:text-muted-foreground"
            {...inputProps}
          />
          {suffix && (
            <span aria-hidden className="col-start-2 row-span-2 row-start-1 text-base text-muted-foreground">
              {suffix}
            </span>
          )}
        </label>
        {message}
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div
        className={cn(
          'flex min-h-12 items-center gap-2 rounded-md border bg-field px-4 transition-colors focus-within:ring-3 focus-within:ring-ring/50',
          hasError ? 'border-destructive' : 'border-input',
        )}
      >
        <input
          id={id}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-muted-foreground"
          {...inputProps}
        />
        {suffix && (
          <span aria-hidden className="shrink-0 text-base text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
      {message}
    </div>
  )
}
