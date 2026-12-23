import type { ChartConfig } from './chart'

/**
 * 계열 색 역할. 차트는 색 이름이 아니라 역할로 칠한다(값은 `index.css`의 `--chart-*`, 라이트·다크 따로 검사한 값).
 * - `primary`: 주 계열(이번 기간). 막대 차트에서는 강조 막대.
 * - `primaryMuted`: 같은 계열의 덜 강조된 막대.
 * - `comparison`: 비교 계열(이전 기간). 색만으로 구분하지 않도록 선은 점선, 범례도 점선 모양으로 그린다.
 * - `third`·`fourth`: 구성 차트의 셋째·넷째 범주. 범주 순서는 `primary → comparison → third → fourth`로 고정한다(돌려 쓰지 않음).
 * - `other`: 다섯째부터 묶는 무채색 "그 외".
 */
export type ChartTone = 'primary' | 'primaryMuted' | 'comparison' | 'third' | 'fourth' | 'other'

/** HTML 표식(범례 네모·읽기 줄 점)용 배경 클래스 */
export const TONE_FILL: Record<ChartTone, string> = {
  primary: 'bg-chart-1',
  primaryMuted: 'bg-chart-1-muted',
  comparison: 'bg-chart-2',
  third: 'bg-chart-3',
  fourth: 'bg-chart-4',
  other: 'bg-chart-other',
}

/** HTML 안 작은 SVG 표식(범례·읽기 줄의 짧은 선)용 선 클래스 */
export const TONE_STROKE: Record<ChartTone, string> = {
  primary: 'stroke-chart-1',
  primaryMuted: 'stroke-chart-1-muted',
  comparison: 'stroke-chart-2',
  third: 'stroke-chart-3',
  fourth: 'stroke-chart-4',
  other: 'stroke-chart-other',
}

/**
 * recharts 그림의 색. 역할이 곧 `--chart-*` 토큰(라이트·다크는 `index.css`가 바꾼다)이라 SVG `fill`·`stroke`에 바로 넣는다.
 * shadcn `ChartContainer`의 `config`로 `--color-*` 변수를 만들지 않는 이유: 그 경로는 `ChartStyle`이 `<style>` 요소를
 * 그려 넣는데, CSP `style-src 'self'`('unsafe-inline' 없음)에서 막힌다(MDN style-src "Unsafe inline styles").
 * 토큰 변수는 정적 CSS 파일에 이미 있으므로 인라인 스타일이 필요 없다.
 */
const TONE_COLOR: Record<ChartTone, string> = {
  primary: 'var(--chart-1)',
  primaryMuted: 'var(--chart-1-muted)',
  comparison: 'var(--chart-2)',
  third: 'var(--chart-3)',
  fourth: 'var(--chart-4)',
  other: 'var(--chart-other)',
}

export const toneColor = (tone: ChartTone) => TONE_COLOR[tone]

/**
 * shadcn `ChartContainer`에 넘기는 빈 설정. 색 항목이 없으면 `ChartStyle`이 아무것도 그리지 않는다(`<style>` 없음).
 * 색은 `toneColor`가 맡는다. 여기에 `color`·`theme` 항목을 넣지 않는다(CSP 위반).
 */
export const NO_STYLE_CHART_CONFIG = {} satisfies ChartConfig

/** 선 모양. 비교 계열은 점선(색을 구분하기 어려운 사람·흑백 인쇄에서도 두 선이 갈린다). */
export type LineStyle = 'solid' | 'dashed'
