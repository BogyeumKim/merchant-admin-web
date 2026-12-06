import { Badge, type BadgeTone } from '@/shared/ui/badge'

/**
 * 상태 표기 규칙 "평상 = 회색 글자, 주의 = 배지"(토스·SOL 거래 목록처럼 배지는 예외에만 눈에 띄게).
 * 승인·완료·대기처럼 할 일이 없는 상태는 회색 글자, 취소·실패·거절·만료처럼 확인할 일이 있는 상태만 배지다.
 * 배지가 드물어야 배지가 보인다: 모든 행에 색 배지가 있으면 주의 상태가 묻힌다.
 */
export function StatusMark({ label, tone }: { label: string; tone: BadgeTone | null }) {
  if (tone) return <Badge tone={tone}>{label}</Badge>
  return <span className="text-sm text-muted-foreground">{label}</span>
}
