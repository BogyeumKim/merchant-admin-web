import type { ChartConfig } from './chart'

/**
 * 계열 색 역할. 차트는 색 이름이 아니라 역할로 칠한다(값은 `index.css`의 `--chart-*`, 라이트·다크 따로 검사한 값).
 * - `primary`: 주 계열(이번 기간). 막대 차트에서는 강조 막대.
 * - `primaryMuted`: 같은 계열의 덜 강조된 막대.
 * - `comparison`: 비교 계열(이전 기간). 색만으로 구분하지 않도록 선은 점선, 범례도 점선 모양으로 그린다.
 * 범주 계열(3개 이상)이 필요해지면 `--chart-3`…을 검사 스크립트로 확인한 뒤 여기 역할로 더한다(순서 고정, 돌려 쓰지 않음).
 */
export type ChartTone = 'primary' | 'primaryMuted' | 'comparison'

/** HTML 표식(범례 네모·읽기 줄 점)용 배경 클래스 */
export const TONE_FILL: Record<ChartTone, string> = {
  primary: 'bg-chart-1',
  primaryMuted: 'bg-chart-1-muted',
  comparison: 'bg-chart-2',
}

/** HTML 안 작은 SVG 표식(범례·읽기 줄의 짧은 선)용 선 클래스 */
export const TONE_STROKE: Record<ChartTone, string> = {
  primary: 'stroke-chart-1',
  primaryMuted: 'stroke-chart-1-muted',
  comparison: 'stroke-chart-2',
}

/**
 * recharts 그림의 색(shadcn `ChartContainer` 설정). 역할마다 `--color-tone-<역할>`을 만들고 그림은 `toneColor`로 그 변수를 쓴다.
 * 키에 `tone-`을 붙인 것은 앱 토큰(`--color-primary` = 브랜드 빨강 등)을 차트 안에서 덮어쓰지 않기 위해서다.
 */
export const TONE_CHART_CONFIG = {
  'tone-primary': { color: 'var(--chart-1)' },
  'tone-primaryMuted': { color: 'var(--chart-1-muted)' },
  'tone-comparison': { color: 'var(--chart-2)' },
} satisfies ChartConfig

export const toneColor = (tone: ChartTone) => `var(--color-tone-${tone})`

/** 선 모양. 비교 계열은 점선(색을 구분하기 어려운 사람·흑백 인쇄에서도 두 선이 갈린다). */
export type LineStyle = 'solid' | 'dashed'
