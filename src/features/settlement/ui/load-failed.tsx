import { useT } from '@/shared/i18n'
import { Amount } from '@/shared/ui/amount'
import { Card } from '@/shared/ui/card'

/**
 * 정산 탭 불러오기 실패의 값 자리(사용자 지시 2026-12-06). 실패해도 화면 배치(머리·기간 줄·달력·요약 카드·목록 틀)는
 * 그대로 두고 값 자리만 "-"로 채운다. 실패를 알리고 다시 부르는 곳은 요약 카드의 `RefreshStatus`("불러오지 못했어요 ↻") 하나다.
 */

/** 값 자리: 눈에는 "-", 스크린리더에는 "불러오지 못함". */
export function Unavailable() {
  const t = useT()
  return (
    <>
      <span aria-hidden>-</span>
      <span className="sr-only">{t('settle.unavailable')}</span>
    </>
  )
}

/** 금액 또는 "-"(값을 못 불러왔을 때). `hero`는 카드 맨 위 큰 금액. */
export function AmountOrUnavailable({ value, size }: { value: number | undefined; size?: 'hero' }) {
  if (value !== undefined) return <Amount value={value} size={size} />
  return size === 'hero' ? (
    <span className="block text-3xl font-bold">
      <Unavailable />
    </span>
  ) : (
    <Unavailable />
  )
}

/** 목록 틀: 실패한 목록 자리에 줄 모양 그대로 "-"를 채운 카드(줄 수는 스켈레톤과 같게). */
export function UnavailableRows({ rows = 3 }: { rows?: number }) {
  const t = useT()
  return (
    <Card padding="list" aria-label={t('settle.unavailable')} role="group">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          aria-hidden
          className="flex min-h-18 items-center justify-between gap-4 px-6 py-4 text-muted-foreground [&+&]:border-t [&+&]:border-separator"
        >
          <span className="text-base font-semibold">-</span>
          <span className="text-base font-semibold">-</span>
        </div>
      ))}
    </Card>
  )
}
