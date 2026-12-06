import { useId, type ReactNode } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { ToolIcon } from '@/shared/ui/tool-icon'

type PeriodStepperProps = {
  /** 가운데 글자(예: "12월", "2025년 11월") */
  label: string
  prevLabel: string
  nextLabel: string
  canPrev: boolean
  canNext: boolean
  onPrev: () => void
  onNext: () => void
  /**
   * 가운데 글자를 누르면 할 일(보통 기간 선택 시트 열기, 토스 "◀ 12월 ▶"). 있으면 글자가 버튼이 되고 ⌄를 붙인다.
   * `pickerLabel`은 그 버튼의 스크린리더 이름(예: "조회 월 선택, 2026년 12월").
   */
  onPick?: () => void
  pickerLabel?: string
  /**
   * 다음으로 갈 수 없는 이유(예: "이번 달까지 볼 수 있어요"). 마지막 기간에서만 가운데 글자 아래에 작게 보이고
   * [다음]의 설명(aria-describedby)이 된다. 없으면 글자 없이 [다음]만 흐리게 둔다.
   */
  nextBlockedNote?: string
}

/**
 * [<] 기간 [>]. 이전/다음 버튼은 44px 원형. 끝에 닿으면 흐리게 두고 눌러도 아무것도 하지 않는다(`aria-disabled`).
 * `disabled`로 막지 않는 이유: 초점이 사라지면 스크린리더·키보드 사용자는 왜 못 가는지 들을 수 없다(이유는 `nextBlockedNote`).
 * 가운데 글자는 바뀔 때 스크린리더가 읽도록 polite live region이다.
 */
export function PeriodStepper({
  label,
  prevLabel,
  nextLabel,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onPick,
  pickerLabel,
  nextBlockedNote,
}: PeriodStepperProps) {
  const noteId = useId()
  const showNote = !canNext && nextBlockedNote !== undefined

  return (
    <div className="flex flex-col items-center">
      <div className="flex w-full items-center justify-between gap-2">
        <StepButton label={prevLabel} enabled={canPrev} onClick={onPrev}>
          <ToolIcon icon={ChevronLeft} />
        </StepButton>
        <div className="flex min-w-0 flex-1 justify-center">
          {onPick ? (
            <button
              type="button"
              onClick={onPick}
              aria-haspopup="dialog"
              aria-label={pickerLabel}
              className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-lg font-semibold tabular-nums transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted"
            >
              <span aria-live="polite">{label}</span>
              <ChevronDown className="size-5 text-muted-foreground" aria-hidden />
            </button>
          ) : (
            <h2 aria-live="polite" className="text-center text-lg font-semibold tabular-nums">
              {label}
            </h2>
          )}
        </div>
        <StepButton label={nextLabel} enabled={canNext} onClick={onNext} describedBy={showNote ? noteId : undefined}>
          <ToolIcon icon={ChevronRight} />
        </StepButton>
      </div>
      {/* 이유는 줄 전체 폭으로 아래에 둔다: 가운데 칸에 넣으면 큰 글씨에서 화살표 사이 좁은 칸에 한 낱말씩 꺾인다. */}
      {showNote && (
        <p id={noteId} className="text-center text-xs text-balance break-keep text-muted-foreground">
          {nextBlockedNote}
        </p>
      )}
    </div>
  )
}

function StepButton({
  label,
  enabled,
  onClick,
  describedBy,
  children,
}: {
  label: string
  enabled: boolean
  onClick: () => void
  describedBy?: string
  children: ReactNode
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={enabled ? onClick : undefined}
      aria-disabled={!enabled || undefined}
      aria-label={label}
      aria-describedby={describedBy}
      className={cn('shrink-0', !enabled && 'text-muted-foreground opacity-40 hover:bg-transparent active:scale-100')}
    >
      {children}
    </Button>
  )
}
