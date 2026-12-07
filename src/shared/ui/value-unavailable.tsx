import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'

import { Card } from './card'

/**
 * 불러오지 못한 값 자리(사용자 지시 2026-12-06): 화면 배치는 그대로 두고 값만 "-"로 채운다.
 * 눈에는 "-", 스크린리더는 "불러오지 못함"을 읽는다. 실패 사실과 다시 불러오기는 목록·요약 화면이면 위 `RefreshStatus` 줄,
 * 상세 화면이면 첫 카드 맨 아래 `LoadFailedRetry`가 맡는다.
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

/**
 * 목록을 못 불러왔을 때 목록 자리: 줄 모양 그대로 양쪽 값만 "-"로 채운 카드(줄 수는 스켈레톤과 같게).
 * 화면 배치를 오류 화면으로 바꾸지 않는다. 스크린리더는 카드 하나를 "불러오지 못함"으로 읽는다.
 * 줄 사이 선은 실제 목록(`RowList inset="none"`)과 같이 좌우 24 안쪽에서 그린다(카드 끝까지 닿으면 다른 모양으로 보인다).
 */
export function ValueUnavailableRows({ rows = 3 }: { rows?: number }) {
  const t = useT()
  return (
    <Card padding="list" aria-label={t('common.unavailable')} role="group">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          aria-hidden
          className="relative flex min-h-18 items-center justify-between gap-4 px-6 py-4 text-muted-foreground [&+&]:before:absolute [&+&]:before:inset-x-6 [&+&]:before:top-0 [&+&]:before:h-px [&+&]:before:bg-separator"
        >
          <span className="text-base font-semibold">-</span>
          <span className="text-base font-semibold">-</span>
        </div>
      ))}
    </Card>
  )
}
