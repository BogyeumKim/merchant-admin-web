import { useId, type ReactNode } from 'react'
import { ChevronDown24Regular } from '@fluentui/react-icons/headless/svg/chevron-down'
import { ChevronLeft24Regular } from '@fluentui/react-icons/headless/svg/chevron-left'
import { ChevronRight24Regular } from '@fluentui/react-icons/headless/svg/chevron-right'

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
   * 다음으로 갈 수 없는 이유(예: "이번 달까지 볼 수 있어요"). 마지막 기간에서만 [다음]의 설명(aria-describedby)이 된다.
   * 화면에는 보이지 않는다(sr-only): 보이는 신호는 흐린 [다음] 하나다.
   */
  nextBlockedNote?: string
}

/**
 * [<] 기간 [>]. 이전/다음 버튼은 44px 원형. 끝에 닿으면 흐리게 두고 눌러도 아무것도 하지 않는다(`aria-disabled`).
 * `disabled`로 막지 않는 이유: 초점이 사라지면 스크린리더·키보드 사용자는 왜 못 가는지 들을 수 없다(이유는 `nextBlockedNote`).
 * 가운데 ⌄와 화살표는 `ToolIcon` 규격(24, 무채색)이다.
 * 가운데 글자가 바뀌면 스크린리더가 한 번 읽는다: 알림 영역은 화면 밖 글자 하나뿐이다. 보이는 글자(버튼 이름·제목)에도 알림을 두면
 * 버튼 이름(`pickerLabel`에 기간이 들어 있다)과 알림이 겹쳐 같은 기간을 두 번 읽었다.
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
    // 칸 폭으로 배치를 고른다(`@container`): 넓으면 [<] 기간 [>] 한 줄, 좁으면(큰 글씨 폰) 화살표 줄 아래에
    // 기간 글자를 전체 폭으로 내린다. "11월 30일 ~ 12월 6일"이 화살표 사이 좁은 칸에서 한 낱말씩 다섯 줄로 꺾이지 않게.
    // 기준: 화살표 두 개와 간격(px 104)을 빼고 기간 글자 칸이 11rem 미만이면. 328px 칸이면 100%는 한 줄, 글자 130% 이상은 두 줄.
    <div className="@container">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 [grid-template-areas:'prev_label_next'] @max-[calc(11rem+104px)]:[grid-template-areas:'prev_._next'_'label_label_label']">
        <StepButton label={prevLabel} enabled={canPrev} onClick={onPrev} className="[grid-area:prev]">
          <ToolIcon icon={ChevronLeft24Regular} />
        </StepButton>
        <div className="flex min-w-0 justify-center text-center [grid-area:label]">
          {onPick ? (
            <button
              type="button"
              onClick={onPick}
              aria-haspopup="dialog"
              aria-label={pickerLabel}
              className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-lg font-semibold tabular-nums transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted"
            >
              <span>{label}</span>
              <ToolIcon icon={ChevronDown24Regular} className="text-muted-foreground" />
            </button>
          ) : (
            <h2 className="text-lg font-semibold tabular-nums">{label}</h2>
          )}
        </div>
        <StepButton
          label={nextLabel}
          enabled={canNext}
          onClick={onNext}
          describedBy={showNote ? noteId : undefined}
          className="[grid-area:next]"
        >
          <ToolIcon icon={ChevronRight24Regular} />
        </StepButton>
      </div>
      <span aria-live="polite" className="sr-only">
        {label}
      </span>
      {/* 막힌 이유는 화면에 늘 띄우지 않는다(토스: [>]만 흐림). [다음]에 초점이 가면 스크린리더가 설명으로 읽는다. */}
      {showNote && (
        <span id={noteId} className="sr-only">
          {nextBlockedNote}
        </span>
      )}
    </div>
  )
}

function StepButton({
  label,
  enabled,
  onClick,
  describedBy,
  className,
  children,
}: {
  label: string
  enabled: boolean
  onClick: () => void
  describedBy?: string
  className?: string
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
      className={cn(
        'shrink-0',
        !enabled && 'text-muted-foreground opacity-40 hover:bg-transparent active:scale-100',
        className,
      )}
    >
      {children}
    </Button>
  )
}
