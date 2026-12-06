import { cn } from '@/shared/lib/utils'

import { BottomSheetContent, BottomSheetHeader, SHEET_BODY_CLASS, SHEET_TOGGLE_ITEM_CLASS } from './bottom-sheet'
import { Sheet, SheetDescription } from './sheet'
import { ToggleGroup, ToggleGroupItem } from './toggle-group'

export type PeriodPickerOption = { value: string; label: string; disabled?: boolean }
/** 연도 하나(제목 "2026년") 아래의 칸들(월 12칸, 신고 기간 2칸 …). */
export type PeriodPickerGroup = { label: string; options: readonly PeriodPickerOption[] }

type PeriodPickerSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** 시트 설명(스크린리더). 예: "고르면 바로 바뀌어요" */
  description: string
  /** 최근 연도가 먼저. */
  groups: readonly PeriodPickerGroup[]
  value: string
  /** 칸을 고르면 부른다. 시트는 사용처가 닫는다(`onOpenChange(false)`), 확인 버튼은 없다(고르면 바로 적용). */
  onSelect: (value: string) => void
}

/**
 * 기간 선택 시트: 연도 제목 + 칸 격자(`PeriodStepper`의 가운데 글자를 누르면 연다).
 * SOL "조회 월 선택"처럼 연·월을 한 번에 보여 주되, 휠 대신 격자라 한 번 눌러 고르고 바로 닫힌다(토스 월 선택처럼 확인 버튼 없음).
 * 칸은 rem 최소 폭(4.5rem)으로 채워 폰 4칸, 큰 글씨에서는 칸 수가 줄어든다(글자가 칸 밖으로 넘치지 않게).
 * 고를 수 없는 칸(앞으로 올 달, 조회 범위 밖)은 흐리게 두고 누를 수 없다.
 */
export function PeriodPickerSheet({
  open,
  onOpenChange,
  title,
  description,
  groups,
  value,
  onSelect,
}: PeriodPickerSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <BottomSheetContent>
        <BottomSheetHeader title={title}>
          <SheetDescription className="sr-only">{description}</SheetDescription>
        </BottomSheetHeader>
        <div className={SHEET_BODY_CLASS}>
          <div className="flex flex-col gap-6 pt-1">
            {groups.map((group) => (
              <section key={group.label} className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-muted-foreground">{group.label}</h3>
                <ToggleGroup
                  type="single"
                  spacing={2}
                  aria-label={group.label}
                  // 다른 연도의 칸을 고른 상태면 이 묶음에는 고른 칸이 없다(빈 값).
                  value={group.options.some((option) => option.value === value) ? value : ''}
                  onValueChange={(next) => {
                    // 같은 칸을 다시 누르면 빈 값이 온다: 고른 값을 그대로 두고 시트만 닫는다.
                    onSelect(next === '' ? value : next)
                  }}
                  className="grid w-full grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))]"
                >
                  {group.options.map((option) => (
                    <ToggleGroupItem
                      key={option.value}
                      value={option.value}
                      disabled={option.disabled}
                      className={cn(SHEET_TOGGLE_ITEM_CLASS, 'w-full tabular-nums')}
                    >
                      {option.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </section>
            ))}
          </div>
        </div>
      </BottomSheetContent>
    </Sheet>
  )
}
