import { useRef, type KeyboardEvent } from 'react'

import { cn } from '@/shared/lib/utils'

export type ChipOption<T extends string> = { value: T; label: string }

type ChipGroupProps<T extends string> = {
  /** 그룹 이름(스크린리더). 예: "조회 기간" */
  label: string
  options: readonly ChipOption<T>[]
  value: T
  onValueChange: (value: T) => void
  /** compact: 좌우 여백 12(기본 16). 칩 줄 옆에 다른 버튼을 한 줄로 둘 때. 높이(44 이상)는 같다. */
  size?: 'default' | 'compact'
  className?: string
}

/**
 * 하나만 고르는 필터 칩(기간: 오늘/7일/1개월/직접 선택, 상태: 전체/승인/취소 …).
 * 넘치면 다음 줄로 감싼다(가로 스크롤 없음, 큰 글씨에서도 모두 보임).
 * 선택된 칩은 중립 강조(ink 채움 + card 글자: 라이트 #2D3640/#FFF 12.3, 다크 #F2F6FF/#1D2433 14.3). 빨강(action)은 CTA 전용이라 필터에 쓰지 않는다.
 * 키보드: 라디오 그룹처럼 방향키로 옮기며 바로 고른다. "직접 선택"처럼 시트를 여는 칩도 같은 `onValueChange`로 받는다.
 */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onValueChange,
  size = 'default',
  className,
}: ChipGroupProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const move = (event: KeyboardEvent, index: number) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0
    if (step === 0) return
    event.preventDefault()
    const nextIndex = (index + step + options.length) % options.length
    const next = options[nextIndex]
    if (!next) return
    onValueChange(next.value)
    refs.current[nextIndex]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((option, index) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(option.value)}
            onKeyDown={(event) => move(event, index)}
            className={cn(
              'inline-flex min-h-11 items-center rounded-full border py-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              size === 'compact' ? 'px-3' : 'px-4',
              selected
                ? 'border-transparent bg-ink text-card'
                : 'border-border bg-card text-foreground hover:bg-muted/60 active:bg-muted',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
