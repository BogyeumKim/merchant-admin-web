import { cn } from '@/shared/lib/utils'

import { ToggleGroup, ToggleGroupItem } from './toggle-group'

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
 * 칩 모양. 원본 `ToggleGroupItem`(높이 고정 36, 한 줄 고정, 선택 accent)을 우리 칩으로 덮는다: 높이는 최소 44(큰 글씨에서 늘어남),
 * 한 줄을 혼자 차지해도 넘치는 긴 이름만 칩 안에서 줄바꿈한다(`max-w-full whitespace-normal`).
 * 선택된 칩은 중립 강조(ink 채움 + card 글자: 라이트 #2D3640/#FFF 12.3, 다크 #F2F6FF/#1D2433 14.3).
 * 빨강(action)은 CTA 전용이라 필터에 쓰지 않는다.
 */
const CHIP_CLASS =
  'h-auto min-h-11 max-w-full rounded-full border border-border whitespace-normal transition-colors bg-card py-2 text-sm font-semibold text-foreground hover:bg-muted/60 hover:text-foreground active:bg-muted data-[state=on]:border-transparent data-[state=on]:bg-ink data-[state=on]:text-card data-[state=on]:hover:bg-ink data-[state=on]:hover:text-card'

/**
 * 하나만 고르는 필터 칩(기간: 오늘/7일/1개월/직접 선택, 상태: 전체/승인/취소 …). 안쪽은 shadcn `ToggleGroup`(type="single")이다.
 * 보통은 넘치면 다음 줄로 감싼다(가로 스크롤 없음).
 * 큰 글씨(`large-text:`)에서는 한 줄 가로 스크롤로 바꾼다(당근 필터 칩): 감싸면 칩이 네 줄로 쌓여 화면 첫 높이를 칩이 다 차지한다.
 * 화면 규칙(가로 스크롤 없음)의 예외는 이 칩 줄 하나뿐이다: 칩은 서로 독립된 선택지라 일부가 옆으로 밀려 있어도 읽기가 끊기지 않고,
 * 잘린 칩 끝이 보여 옆에 더 있다는 것이 드러난다. 고른 칩은 Radix가 초점을 줄 때 스크롤해 보인다.
 * 칩 폭이 글자 폭이 되도록 줄바꿈을 끄고(`whitespace-nowrap`), 포커스 링(바깥 4px)이 스크롤 칸에 잘리지 않게 안쪽 여백 4px를 둔다.
 * 키보드: 방향키로 칩 사이를 옮기고 Space·Enter로 고른다(Radix 토글 그룹 동작).
 * 늘 하나가 골라져 있어야 하므로 고른 칩을 다시 눌러 끄는 것(빈 값)은 무시한다.
 */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onValueChange,
  size = 'default',
  className,
}: ChipGroupProps<T>) {
  return (
    <ToggleGroup
      type="single"
      spacing={2}
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        const option = options.find((item) => item.value === next)
        if (option) onValueChange(option.value)
      }}
      className={cn(
        'w-auto flex-wrap',
        'large-text:-m-1 large-text:max-w-[calc(100%+0.5rem)] large-text:[scrollbar-width:none] large-text:flex-nowrap large-text:overflow-x-auto large-text:overscroll-x-contain large-text:p-1',
        className,
      )}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className={cn(
            CHIP_CLASS,
            'large-text:max-w-none large-text:shrink-0 large-text:whitespace-nowrap',
            size === 'compact' ? 'px-3' : 'px-4',
          )}
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
