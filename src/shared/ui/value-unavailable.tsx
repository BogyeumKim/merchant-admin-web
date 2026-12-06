import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'

/**
 * 불러오지 못한 값 자리(사용자 지시 2026-12-06): 화면 배치는 그대로 두고 값만 "-"로 채운다.
 * 눈에는 "-", 스크린리더는 "불러오지 못함"을 읽는다. 실패 사실과 다시 불러오기는 화면 위 `RefreshStatus` 줄이 맡는다.
 * 금액은 `<Amount unavailable />`가 이 부품을 쓴다. 건수·글자 값은 이 부품을 그대로 둔다.
 */
export function ValueUnavailable({ className }: { className?: string }) {
  const t = useT()
  return (
    <span className={cn('tabular-nums', className)}>
      <span aria-hidden>-</span>
      <span className="sr-only">{t('common.unavailable')}</span>
    </span>
  )
}
