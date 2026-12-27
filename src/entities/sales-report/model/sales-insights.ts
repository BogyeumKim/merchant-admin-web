/**
 * 리포트 응답에서 요약 문장에 쓸 값을 뽑는다(화면 문구와 무관한 계산만). 같은 값이 차트 강조 막대도 정한다.
 */

/** 가장 큰 값의 칸. 모두 0이면 `null`(요약 문장 대신 "매출이 없어요"). 같은 값이면 앞 칸. */
export function peakIndex(values: readonly number[]): number | null {
  let best: number | null = null
  values.forEach((value, index) => {
    if (value > 0 && (best === null || value > (values[best] ?? 0))) best = index
  })
  return best
}

/** 증감. `noPrevious`: 이전 기간 매출이 없어 비율을 낼 수 없다. */
export type SalesChange =
  { type: 'noPrevious' } | { type: 'same' } | { type: 'up' | 'down'; amount: number; ratio: number }

/** 이전 기간 대비 증감. 금액은 늘 양수, 방향은 `type`으로(부호를 색으로만 알리지 않게 화면이 글자로 쓴다). */
export function salesChange({ total, previous }: { total: number; previous: { total: number } }): SalesChange {
  if (previous.total <= 0) return { type: 'noPrevious' }
  const diff = total - previous.total
  if (diff === 0) return { type: 'same' }
  return { type: diff > 0 ? 'up' : 'down', amount: Math.abs(diff), ratio: Math.abs(diff) / previous.total }
}

/** 진행 중인 기간인지(비교가 "전월 같은 기간"인지). 마지막 날에도 오늘까지 집계했으면 진행 중이다. */
export const isOngoing = ({ asOf, to }: { asOf: string; to: string }, today: string) => asOf < to || asOf === today

/** 날짜별 매출 → 누적(기간 비교 선 차트용). 이전 기간은 하루 전체라 오늘 점의 간격은 비교 문장(같은 시각까지)과 조금 다를 수 있다. */
export function cumulative(amounts: readonly number[]): number[] {
  let running = 0
  return amounts.map((amount) => (running += amount))
}
