import { useRef } from 'react'

import { SCROLL_EDGE_FADE_CLASS, useScrollEdges } from '@/shared/lib/use-scroll-edges'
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
 * 칩 모양. 원본 `ToggleGroupItem`(높이 고정 36, 선택 accent)을 우리 칩으로 덮는다: 높이는 최소 44(큰 글씨에서 늘어남),
 * 칩 폭은 글자 폭(줄바꿈 없음, 줄어들지 않음).
 * 선택된 칩은 중립 강조(ink 채움 + card 글자: 라이트 #2D3640/#FFF 12.3, 다크 #F2F6FF/#1D2433 14.3).
 * 빨강(action)은 CTA 전용이라 필터에 쓰지 않는다.
 */
const CHIP_CLASS =
  'h-auto min-h-11 shrink-0 rounded-full border border-border whitespace-nowrap transition-colors bg-card py-2 text-sm font-semibold text-foreground hover:bg-muted/60 hover:text-foreground active:bg-muted data-[state=on]:border-transparent data-[state=on]:bg-ink data-[state=on]:text-card data-[state=on]:hover:bg-ink data-[state=on]:hover:text-card'

/**
 * 하나만 고르는 필터 칩(기간: 오늘/7일/1개월/직접 선택, 상태: 전체/승인/취소 …). 안쪽은 shadcn `ToggleGroup`(type="single")이다.
 * 늘 한 줄이고 넘치면 가로로 스크롤한다(토스·당근 필터 칩, 2026-12-07 기기 점검): 감싸면 "앱 사용" 하나만 다음 줄에 남거나
 * 큰 글씨에서 칩이 네 줄로 쌓여 화면 첫 높이를 칩이 다 차지한다. 큰 글씨용 분기를 따로 두지 않는다.
 * 화면 규칙(가로 스크롤 없음)의 예외는 이 칩 줄과 정산 상태 탭뿐이다: 칩은 서로 독립된 선택지라 일부가 옆으로 밀려 있어도
 * 읽기가 끊기지 않는다. 스크롤바는 숨기고 가려진 쪽 끝을 흐리게 해 옆에 더 있다는 것을 알린다(`SCROLL_EDGE_FADE_CLASS`).
 * 포커스 링(바깥 3px)이 스크롤 칸에 잘리지 않게 안쪽 여백 4px를 두고 같은 만큼 바깥 여백을 빼 왼쪽 끝을 맞춘다.
 * 고른 칩은 Radix가 초점을 줄 때 스크롤해 보인다.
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
  const ref = useRef<HTMLDivElement>(null)
  const { start, end } = useScrollEdges(ref)
  return (
    <ToggleGroup
      ref={ref}
      data-fade-start={start || undefined}
      data-fade-end={end || undefined}
      type="single"
      spacing={2}
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        const option = options.find((item) => item.value === next)
        if (option) onValueChange(option.value)
      }}
      className={cn(
        '-m-1 w-auto max-w-[calc(100%+0.5rem)] min-w-0 [scrollbar-width:none] flex-nowrap overflow-x-auto overscroll-x-contain p-1',
        SCROLL_EDGE_FADE_CLASS,
        className,
      )}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className={cn(CHIP_CLASS, size === 'compact' ? 'px-3' : 'px-4')}
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
