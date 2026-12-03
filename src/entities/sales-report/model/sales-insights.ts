import type { SalesReport } from '../api/sales-report-api'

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
export function salesChange({ total, previous }: Pick<SalesReport, 'total' | 'previous'>): SalesChange {
  if (previous.total <= 0) return { type: 'noPrevious' }
  const diff = total - previous.total
  if (diff === 0) return { type: 'same' }
  return { type: diff > 0 ? 'up' : 'down', amount: Math.abs(diff), ratio: Math.abs(diff) / previous.total }
}

/** 날짜별 매출 → 누적(기간 비교 선 차트용: 누적이면 마지막 점의 간격이 곧 합계 차이라 흐름과 결과를 한 번에 본다). */
export function cumulative(amounts: readonly number[]): number[] {
  let running = 0
  return amounts.map((amount) => (running += amount))
}
