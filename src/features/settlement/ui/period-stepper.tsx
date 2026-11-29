import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/shared/ui/button'

type PeriodStepperProps = {
  /** 가운데 글자(예: "2026년 11월") */
  label: string
  prevLabel: string
  nextLabel: string
  canPrev: boolean
  canNext: boolean
  onPrev: () => void
  onNext: () => void
}

/**
 * [<] 기간 [>]. 이전/다음 버튼은 44px 원형. 끝에 닿으면 disabled(더 볼 자료가 없음).
 * 가운데 글자는 바뀔 때 스크린리더가 읽도록 polite live region이다.
 */
export function PeriodStepper({ label, prevLabel, nextLabel, canPrev, canNext, onPrev, onNext }: PeriodStepperProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Button variant="ghost" size="icon" onClick={onPrev} disabled={!canPrev} aria-label={prevLabel}>
        <ChevronLeft className="size-6" aria-hidden />
      </Button>
      <h2 aria-live="polite" className="min-w-0 text-center text-lg font-semibold tabular-nums">
        {label}
      </h2>
      <Button variant="ghost" size="icon" onClick={onNext} disabled={!canNext} aria-label={nextLabel}>
        <ChevronRight className="size-6" aria-hidden />
      </Button>
    </div>
  )
}
