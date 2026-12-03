/**
 * 차트 값 축 계산. 눈금은 0 · 가운데 · 위 끝 세 개만 둔다(작은 화면에서 숫자가 많으면 막대보다 축이 시끄럽다).
 * 위 끝은 1·2·2.5·5·10 × 10^n 중 최댓값 이상인 가장 작은 값이라 가운데 눈금도 깔끔한 수가 된다.
 */
const NICE_STEPS = [1, 2, 2.5, 5, 10] as const

export function niceMax(max: number): number {
  if (!(max > 0)) return 1
  const magnitude = 10 ** Math.floor(Math.log10(max))
  const step = NICE_STEPS.find((candidate) => candidate * magnitude >= max) ?? 10
  return step * magnitude
}

/** 값 축 눈금(아래에서 위로): [0, 위 끝/2, 위 끝]. */
export const valueTicks = (top: number): readonly number[] => [0, top / 2, top]

/** 값 → 그림 높이 비율(0~100%). 값이 없으면 0. */
export const toPercent = (value: number | null, top: number) =>
  value === null || top <= 0 ? 0 : Math.max(0, Math.min(100, (value / top) * 100))

/**
 * 가로 눈금 글자의 우선순위. 칸이 좁으면(작은 폰·큰 글씨) `always`만, 넉넉하면 `roomy`까지 보인다.
 * 판단은 그림 영역 폭을 rem으로 잰 컨테이너 쿼리라 글자가 커질수록 같은 화면에서도 눈금이 줄어든다.
 */
export type TickPriority = 'always' | 'roomy' | 'never'

/**
 * 눈금 간격: `every`마다 늘 보이고, `roomyEvery`마다 넉넉할 때 보인다(예: 시간대 6시간마다 / 넉넉하면 3시간마다).
 * 모든 칸에 글자를 두면 `{ every: 1 }`.
 */
export type TickStep = { every: number; roomyEvery?: number }

export function tickPriority(index: number, { every, roomyEvery }: TickStep): TickPriority {
  if (index % every === 0) return 'always'
  if (roomyEvery !== undefined && index % roomyEvery === 0) return 'roomy'
  return 'never'
}
