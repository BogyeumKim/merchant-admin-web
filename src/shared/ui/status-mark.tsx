import { Badge, type BadgeTone } from './badge'

/**
 * 상태 표기 규칙 "평상 = 회색 글자, 주의 = 배지"(토스·SOL 거래 목록처럼 배지는 예외에만 눈에 띄게).
 * 승인·완료·대기처럼 할 일이 없는 상태는 `tone` 없이(또는 `null`) 회색 글자, 취소·실패·거절·만료처럼 확인할 일이 있는 상태만
 * `tone`을 줘 배지로 그린다. 배지가 드물어야 배지가 보인다: 모든 행에 색 배지가 있으면 주의 상태가 묻힌다.
 * 상태마다 `{ label, tone }` 표를 도메인 쪽에 두고 이 부품 하나로 그린다(화면마다 분기를 만들지 않는다).
 */
export function StatusMark({ label, tone = null }: { label: string; tone?: BadgeTone | null }) {
  if (tone) return <Badge tone={tone}>{label}</Badge>
  return <span className="text-sm text-muted-foreground">{label}</span>
}
