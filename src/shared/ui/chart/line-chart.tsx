import { cn } from '@/shared/lib/utils'

import { niceMax, toPercent, type TickStep } from './chart-scale'
import { TONE_FILL, TONE_STROKE, type ChartTone, type LineStyle } from './chart-tone'
import { PlotFrame, ReadoutValue, type ChartFormat } from './plot-frame'

export type LineSeries = {
  key: string
  /** 범례·읽기 줄 이름("이번 주", "지난주") */
  label: string
  tone: ChartTone
  line: LineStyle
  /** 칸마다 값. `null`이면 그 칸부터 선을 끊는다(아직 오지 않은 날). */
  values: readonly (number | null)[]
}

type LineChartProps = {
  /** 주 계열을 먼저, 비교 계열을 뒤에(읽기 줄 순서). 범례는 `ChartLegend`로 같은 순서. */
  series: readonly LineSeries[]
  /** 칸마다 가로 눈금 글자(짧게) */
  ticks: readonly string[]
  /** 칸마다 읽기 줄 제목(길게) */
  labels: readonly string[]
  format: ChartFormat
  tickStep?: TickStep
  /** 처음 읽기 줄이 보여 줄 칸(보통 주 계열의 마지막 값) */
  defaultIndex: number
}

/** 값이 이어지는 구간마다 한 줄(`null`에서 끊는다). 좌표는 칸 가운데(`i + 0.5`), 세로는 0(위)~100(아래). */
function segments(values: readonly (number | null)[], top: number): string[] {
  const runs: string[] = []
  let current: string[] = []
  values.forEach((value, index) => {
    if (value === null) {
      if (current.length > 0) runs.push(current.join(' '))
      current = []
      return
    }
    current.push(`${index + 0.5},${(100 - toPercent(value, top)).toFixed(2)}`)
  })
  if (current.length > 0) runs.push(current.join(' '))
  return runs
}

/**
 * 선 차트(같은 축의 계열 1~3개, 축은 늘 하나). 기간 비교는 이번 기간 실선(chart-1) + 이전 기간 점선(chart-2).
 * SVG는 그림 영역에 맞춰 늘리고(`preserveAspectRatio="none"`) 선 굵기는 화면 기준 2px로 고정한다(`non-scaling-stroke`).
 * 점은 늘어나면 찌그러지므로 SVG가 아니라 HTML 원으로 고른 칸에만 둔다(바탕색 고리 2px로 선 위에서도 보이게).
 */
export function LineChart({ series, ticks, labels, format, tickStep = { every: 1 }, defaultIndex }: LineChartProps) {
  const count = ticks.length
  const top = niceMax(Math.max(0, ...series.flatMap((item) => item.values.map((value) => value ?? 0))))

  return (
    <PlotFrame
      count={count}
      top={top}
      ticks={ticks}
      tickStep={tickStep}
      format={format}
      defaultIndex={defaultIndex}
      cursor="line"
      renderReadout={(index) => (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="font-medium text-muted-foreground">{labels[index]}</span>
          {series.map((item) => (
            <ReadoutValue
              key={item.key}
              marker={<LineKey tone={item.tone} line={item.line} />}
              value={format.value(item.values[index] ?? null)}
              label={item.label}
            />
          ))}
        </span>
      )}
    >
      {(active) => (
        <>
          <svg
            aria-hidden
            className="absolute inset-0 size-full overflow-visible"
            viewBox={`0 0 ${count} 100`}
            preserveAspectRatio="none"
          >
            {/* 비교 계열을 먼저 그려 주 계열이 위에 오게 한다. */}
            {series
              .toReversed()
              .map((item) =>
                segments(item.values, top).map((points) => (
                  <polyline
                    key={`${item.key}-${points}`}
                    points={points}
                    fill="none"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={item.line === 'dashed' ? '4 4' : undefined}
                    vectorEffect="non-scaling-stroke"
                    className={TONE_STROKE[item.tone]}
                  />
                )),
              )}
          </svg>
          {/* 점도 비교 계열을 먼저 그려 주 계열 점이 위에 오게 한다. */}
          {series.toReversed().map((item) => {
            const value = item.values[active] ?? null
            if (value === null) return null
            return (
              <span
                key={item.key}
                aria-hidden
                className={cn(
                  'absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-card',
                  TONE_FILL[item.tone],
                )}
                style={{ left: `${((active + 0.5) / count) * 100}%`, bottom: `${toPercent(value, top)}%` }}
              />
            )
          })}
        </>
      )}
    </PlotFrame>
  )
}

/** 읽기 줄의 짧은 선 표식(범례와 같은 모양). */
function LineKey({ tone, line }: { tone: ChartTone; line: LineStyle }) {
  return (
    <svg className="h-2 w-4 shrink-0" viewBox="0 0 16 8" aria-hidden>
      <line
        x1="1"
        y1="4"
        x2="15"
        y2="4"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray={line === 'dashed' ? '3 3' : undefined}
        className={TONE_STROKE[tone]}
      />
    </svg>
  )
}
