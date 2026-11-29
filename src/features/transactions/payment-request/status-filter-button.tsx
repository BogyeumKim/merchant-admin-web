import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

import { useT, type MessageKey } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { BottomSheetContent, BottomSheetHeader } from '@/shared/ui/bottom-sheet'
import { Sheet, SheetDescription } from '@/shared/ui/sheet'

type StatusFilterButtonProps<T extends string> = {
  value: T
  /** 이 값이면 "필터 없음"으로 보고 강조하지 않는다. */
  defaultValue: T
  options: readonly { value: T; labelKey: MessageKey }[]
  onValueChange: (value: T) => void
}

/**
 * 기간 칩 줄 오른쪽의 작은 상태 필터 버튼. 누르면 라디오 시트가 열린다.
 * 상태 칩 5개를 따로 두면 필터가 두세 줄로 무거워져서, 한 줄에 들어가도록 버튼 하나로 접었다.
 * 기본값이 아니면 선택된 칩과 같은 중립 강조(ink 채움)로 보여 준다(빨강은 CTA 전용).
 */
export function StatusFilterButton<T extends string>({
  value,
  defaultValue,
  options,
  onValueChange,
}: StatusFilterButtonProps<T>) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const current = options.find((option) => option.value === value)
  const currentLabel = current ? t(current.labelKey) : ''
  const active = value !== defaultValue

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${t('paylink.filter.status')}: ${currentLabel}`}
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border py-2 pr-2 pl-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
          active
            ? 'border-transparent bg-ink text-card'
            : 'border-border bg-card text-foreground hover:bg-muted/60 active:bg-muted',
        )}
      >
        <span aria-hidden>{currentLabel}</span>
        <ChevronDown className="size-4 shrink-0" aria-hidden />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <BottomSheetContent>
          <BottomSheetHeader title={t('paylink.filter.status')}>
            <SheetDescription className="sr-only">{t('paylink.filter.statusDescription')}</SheetDescription>
          </BottomSheetHeader>
          {/* 행이 좌우 끝까지 눌리도록 본문 여백(SHEET_BODY_CLASS) 대신 행 안쪽 여백을 쓴다. */}
          <ul
            role="radiogroup"
            aria-label={t('paylink.filter.status')}
            className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-4"
          >
            {options.map((option) => {
              const selected = option.value === value
              return (
                <li key={option.value}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      onValueChange(option.value)
                      setOpen(false)
                    }}
                    className={cn(
                      'flex min-h-14 w-full items-center gap-4 px-6 py-3 text-left text-base outline-none hover:bg-muted/60 focus-visible:bg-muted active:bg-muted',
                      selected && 'font-semibold',
                    )}
                  >
                    <span className="min-w-0 flex-1">{t(option.labelKey)}</span>
                    {selected && <Check className="size-5 shrink-0 text-foreground" aria-hidden />}
                  </button>
                </li>
              )
            })}
          </ul>
        </BottomSheetContent>
      </Sheet>
    </>
  )
}
