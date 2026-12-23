import { useId, type ComponentProps, type ReactNode } from 'react'
import { ErrorCircle24Regular } from '@fluentui/react-icons/headless/svg/error-circle'

import { cn } from '@/shared/lib/utils'

import { Field, FieldDescription, FieldError, FieldLabel } from './field'
import { InputGroup, InputGroupAddon, InputGroupInput } from './input-group'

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
 * 칸 아래 문구(shadcn `FieldError`·`FieldDescription`): 오류가 있으면 오류(아이콘 + 글자), 없으면 도움말.
 * 두 입력 모양이 같이 쓴다.
 */
function FieldMessage({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  if (error) {
    return (
      <FieldError id={`${id}-error`} className="flex items-start gap-1.5">
        <ErrorCircle24Regular className="size-icon-16 h-text-line shrink-0" aria-hidden />
        {error}
      </FieldError>
    )
  }
  if (!hint) return null
  return <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>
}

const describedByOf = (id: string, hint?: string, error?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined

/**
 * `Field` 기본은 오류일 때 라벨·입력 글자까지 빨갛게 칠한다. 우리는 테두리·아이콘·오류 문구로만 알리고
 * field 위에 빨간(action 계열) 글자를 두지 않으므로(대비 4.47) 글자색을 기본으로 되돌린다.
 */
const FIELD_CLASS = 'gap-2 data-[invalid=true]:text-foreground'

/**
 * 라벨형 입력. 안쪽은 shadcn `Field` + `InputGroup`(입력 + 오른쪽 단위 `InputGroupAddon`)이다.
 * 글자 16px(iOS 확대 방지), 높이는 최소 48px(고정하지 않아 큰 글씨에서 늘어난다). 채움은 field, 테두리는 fieldBorder(바깥 대비 3:1).
 * 포커스 링은 `index.css`의 입력칸 규칙이 칸(`InputGroup`) 둘레에 그린다. 오류는 빨간 테두리만(원본의 연한 빨간 그림자는 끈다).
 */
export function TextField({ label, hint, error, suffix, className, ...inputProps }: TextFieldProps) {
  const id = useId()

  return (
    <Field data-invalid={error ? true : undefined} className={cn(FIELD_CLASS, className)}>
      <FieldLabel htmlFor={id} className="text-sm font-semibold">
        {label}
      </FieldLabel>
      <InputGroup className="h-auto min-h-12 gap-2 rounded-md bg-field px-4 has-[[data-slot][aria-invalid=true]]:ring-0 dark:bg-field has-[>[data-align=inline-end]]:[&>input]:pr-0">
        <InputGroupInput
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedByOf(id, hint, error)}
          className="h-auto px-0 py-3 text-base md:text-base"
          {...inputProps}
        />
        {suffix && (
          <InputGroupAddon align="inline-end" aria-hidden className="py-0 pr-0 text-base font-normal">
            {suffix}
          </InputGroupAddon>
        )}
      </InputGroup>
      <FieldMessage id={id} hint={hint} error={error} />
    </Field>
  )
}

/**
 * 채움형 입력: 테두리 없는 회색(secondary) 채움 칸, 칸 안 위에 작은 라벨, 아래 값, 오른쪽 단위.
 * 필터 시트의 금액 범위처럼 두 칸을 한 줄에 둘 때 쓴다(라벨이 칸 밖에 없어 폭을 덜 쓴다).
 * 바깥 틀·아래 문구는 shadcn `Field`, 칸은 직접 그린다: 라벨이 칸 안 위에 있고 단위가 두 줄에 걸쳐 오른쪽에 서는 모양은
 * `InputGroup`(한 줄 또는 위아래 쌓기)으로 만들 수 없다.
 * - 칸 전체가 label이라 작은 라벨·값·단위 어디를 눌러도 입력으로 간다. 입력이 칸의 바로 아래 자식이라 포커스 링
 *   (ink 2px, 오프셋 2px)은 `index.css`의 입력칸 규칙이 칸 둘레에 그린다.
 * - 오류는 입력의 `aria-invalid`로 칸에 빨간 안쪽 테두리를 그린다. `error` 문구가 있으면 켜지고, 여러 칸이 문구 하나를
 *   같이 쓰면 화면이 `aria-invalid`·`aria-describedby`를 직접 넘긴다(색만으로 알리지 않게 문구는 화면이 둔다).
 */
export function FilledTextField({ label, hint, error, suffix, className, ...inputProps }: TextFieldProps) {
  const id = useId()

  return (
    <Field data-invalid={error ? true : undefined} className={cn(FIELD_CLASS, 'min-w-0', className)}>
      <label
        htmlFor={id}
        className="grid min-h-12 min-w-0 cursor-text grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 rounded-2xl bg-secondary px-3 py-2 has-[[aria-invalid=true]]:inset-ring-2 has-[[aria-invalid=true]]:inset-ring-destructive"
      >
        <span className="col-start-1 row-start-1 text-xs text-muted-foreground">{label}</span>
        <input
          id={id}
          className="col-start-1 row-start-2 w-full min-w-0 bg-transparent text-base font-semibold outline-none placeholder:font-normal placeholder:text-muted-foreground"
          {...inputProps}
          aria-invalid={error ? true : inputProps['aria-invalid']}
          aria-describedby={describedByOf(id, hint, error) ?? inputProps['aria-describedby']}
        />
        {suffix && (
          <span aria-hidden className="col-start-2 row-span-2 row-start-1 text-base text-muted-foreground">
            {suffix}
          </span>
        )}
      </label>
      <FieldMessage id={id} hint={hint} error={error} />
    </Field>
  )
}
