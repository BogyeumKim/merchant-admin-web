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

/** 값 축 범위. `bottom`은 0, 음수가 있으면(취소가 더 많은 칸) 0 아래 눈금이다. */
export type ValueScale = { bottom: number; top: number }

/** 음수는 위쪽과 같은 간격(위 끝/2)으로 한두 칸만 내려간다: 눈금 글자가 고르게 놓이고 0선이 눈금에 맞는다. */
export function valueScale(values: readonly number[]): ValueScale {
  const min = Math.min(0, ...values)
  const top = niceMax(Math.max(-min, ...values))
  const step = top / 2
  return { bottom: min < 0 ? -Math.ceil(-min / step) * step : 0, top }
}

/** 값 축 눈금(아래에서 위로): 위 끝의 절반 간격. 음수가 없으면 [0, 위 끝/2, 위 끝]. 모두 0이면 0선만(0.5원 눈금은 뜻이 없다). */
export function valueTicks({ bottom, top }: ValueScale): readonly number[] {
  if (top <= 1) return [0]
  const step = top / 2
  return Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, index) => bottom + index * step)
}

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

/** 금액 숨김 때 모든 막대·선이 쓰는 값과 축 위 끝(그림 높이의 절반). */
export const HIDDEN_VALUE = 1
export const HIDDEN_SCALE: ValueScale = { bottom: 0, top: 2 }
