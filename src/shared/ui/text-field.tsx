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
  className?: string
}

/**
 * 라벨형 입력. 글자 16px(iOS 확대 방지), 높이는 최소 48px. 채움은 field, 테두리는 fieldBorder(바깥 대비 3:1).
 * field 위에 빨간(action 계열) 글자를 두지 않는다(대비 4.47).
 */
export function TextField({ label, hint, error, suffix, className, ...inputProps }: TextFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = error ? errorId : hint ? hintId : undefined

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div
        className={cn(
          'flex min-h-12 items-center gap-2 rounded-md border bg-field px-4 transition-colors focus-within:ring-3 focus-within:ring-ring/50',
          error ? 'border-destructive' : 'border-input',
        )}
      >
        <input
          id={id}
          aria-invalid={error ? true : undefined}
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
      {error ? (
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
      )}
    </div>
  )
}
