/**
 * 계열 색 역할. 차트는 색 이름이 아니라 역할로 칠한다(값은 `index.css`의 `--chart-*`, 라이트·다크 따로 검사한 값).
 * - `primary`: 주 계열(이번 기간). 막대 차트에서는 강조 막대.
 * - `primaryMuted`: 같은 계열의 덜 강조된 막대.
 * - `comparison`: 비교 계열(이전 기간). 색만으로 구분하지 않도록 선은 점선, 범례도 점선 모양으로 그린다.
 * 범주 계열(3개 이상)이 필요해지면 `--chart-3`…을 검사 스크립트로 확인한 뒤 여기 역할로 더한다(순서 고정, 돌려 쓰지 않음).
 */
export type ChartTone = 'primary' | 'primaryMuted' | 'comparison'

export const TONE_FILL: Record<ChartTone, string> = {
  primary: 'bg-chart-1',
  primaryMuted: 'bg-chart-1-muted',
  comparison: 'bg-chart-2',
}

export const TONE_STROKE: Record<ChartTone, string> = {
  primary: 'stroke-chart-1',
  primaryMuted: 'stroke-chart-1-muted',
  comparison: 'stroke-chart-2',
}

/** 선 모양. 비교 계열은 점선(색을 구분하기 어려운 사람·흑백 인쇄에서도 두 선이 갈린다). */
export type LineStyle = 'solid' | 'dashed'
