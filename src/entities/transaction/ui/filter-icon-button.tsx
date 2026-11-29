import type { LucideIcon } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

type FilterIconButtonProps = {
  icon: LucideIcon
  /** 스크린리더 이름. 현재 값을 함께 넣는다(예: "가맹점: 전체 가맹점", "필터, 2개 적용됨"). */
  label: string
  /** 기본값이 아닌 값이 걸려 있으면 테두리를 진하게 하고 점을 단다(색만으로 알리지 않게 요약 줄 글자도 함께 보인다). */
  active: boolean
  onClick: () => void
}

/**
 * 필터 줄의 시트 여는 원형 아이콘 버튼(44px). 기간 칩과 같은 줄 오른쪽에 두려고 글자를 뺐다.
 * 선택 칩(채움)과 헷갈리지 않게 테두리 버튼으로 둔다.
 */
export function FilterIconButton({ icon: Icon, label, active, onClick }: FilterIconButtonProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={label}
      onClick={onClick}
      className={cn(
        'relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border bg-card text-foreground transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted',
        active ? 'border-ink' : 'border-border',
      )}
    >
      <Icon className="size-5" aria-hidden />
      {active && <span aria-hidden className="absolute top-1.5 right-1.5 size-2 rounded-full bg-ink" />}
    </button>
  )
}
