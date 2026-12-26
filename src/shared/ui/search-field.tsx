import { useEffect, useId, useRef, useState } from 'react'
import { DismissCircle24Filled } from '@fluentui/react-icons/headless/svg/dismiss-circle'
import { Search24Regular } from '@fluentui/react-icons/headless/svg/search'

import { cn } from '@/shared/lib/utils'

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from './input-group'

type SearchFieldProps = {
  value: string
  onValueChange: (value: string) => void
  /** 스크린리더 이름(칸 위에 글자 라벨을 두지 않는 검색칸이라 꼭 넘긴다). */
  label: string
  placeholder?: string
  /** 지우기 버튼 이름. */
  clearLabel: string
  /** 서버가 받는 최대 글자 수(넘겨 붙여 넣어도 칸이 자른다). 없으면 제한 없음. */
  maxLength?: number
  className?: string
}

/**
 * 토스 전체 탭식 검색칸: canvas 위 흰 알약 칸 + 돋보기 + 입력 + (입력이 있으면) 지우기. shadcn `InputGroup` 조립이다.
 * - 글자 16px(iOS 확대 방지: shadcn Input의 `md:text-sm`을 되돌린다), 최소 높이 48, 지우기 버튼 44.
 * - 브라우저 기본 지우기(×)는 숨긴다(우리 버튼과 두 개가 겹친다). Esc로도 지운다.
 * - 안내 글자는 짧게 쓴다(칸 폭에 맞춰 자르는 처리를 두지 않는다: 넘치면 문구를 줄인다).
 * - 칸 밖을 손가락으로 끌면(목록 스크롤) 키보드를 내린다. 검색어는 그대로다: iOS는 키보드가 뜬 동안 보이는 영역만 밀어,
 *   그대로 끌면 위에 붙은 제목·조건 줄·검색칸이 화면 밖으로 나간다. 칸 안을 끄는 것(글자 선택)은 그대로 둔다.
 * - 포커스 링은 index.css의 입력칸 규칙(입력을 감싼 칸 둘레에 ink 2px)을 따른다.
 */
export function SearchField({
  value,
  onValueChange,
  label,
  placeholder,
  clearLabel,
  maxLength,
  className,
}: SearchFieldProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) return
    const dismissKeyboard = (event: TouchEvent) => {
      if (event.target !== inputRef.current) inputRef.current?.blur()
    }
    document.addEventListener('touchmove', dismissKeyboard, { passive: true })
    return () => document.removeEventListener('touchmove', dismissKeyboard)
  }, [focused])

  return (
    <InputGroup
      className={cn(
        'h-auto min-h-12 rounded-full border-transparent bg-card px-2 has-[[data-slot=input-group-control]:focus-visible]:border-transparent dark:bg-card',
        className,
      )}
    >
      <InputGroupAddon className="pl-2 text-muted-foreground">
        <Search24Regular className="size-icon-20" aria-hidden />
      </InputGroupAddon>
      <InputGroupInput
        ref={inputRef}
        id={id}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label={label}
        placeholder={placeholder}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value !== '') {
            event.preventDefault()
            onValueChange('')
          }
          // 입력하는 대로 걸러지므로 키보드의 [검색](Enter)은 할 일이 없다: 결과를 가리는 키보드를 내린다.
          // 한글 조합 중 Enter는 글자 확정이므로 내리지 않는다.
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault()
            event.currentTarget.blur()
          }
        }}
        className="h-auto py-3 text-base md:text-base [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value !== '' && (
        // 지우기 버튼(44)에 원본의 위아래 여백까지 더해지면 칸(48)이 첫 글자에서 커져 아래 내용이 밀린다.
        <InputGroupAddon align="inline-end" className="py-0">
          <InputGroupButton
            size="icon-sm"
            aria-label={clearLabel}
            onClick={() => {
              onValueChange('')
              // 버튼이 사라지므로 포커스를 입력칸으로 돌려 이어서 칠 수 있게 한다.
              inputRef.current?.focus()
            }}
            className="size-11 rounded-full text-muted-foreground"
          >
            <DismissCircle24Filled className="size-icon-20" aria-hidden />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}
