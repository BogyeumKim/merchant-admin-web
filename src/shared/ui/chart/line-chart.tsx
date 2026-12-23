import { Line, LineChart as RechartsLineChart, ReferenceDot, ReferenceLine } from 'recharts'

import { HIDDEN_SCALE, HIDDEN_VALUE, valueScale, type TickStep } from './chart-scale'
import { TONE_STROKE, toneColor, type ChartTone, type LineStyle } from './chart-tone'
import { PlotAxes, PlotFrame, PlotSurface, ReadoutValue, type ChartFormat } from './plot-frame'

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

/** recharts 행: 칸마다 `{ key, [계열 key]: 값 }`. 칸 key는 순번(눈금 글자는 겹칠 수 있다). */
type LineRow = { key: string } & Record<string, number | null | string>

/**
 * 선 차트(같은 축의 계열 1~3개, 축은 늘 하나). 기간 비교는 이번 기간 실선(chart-1) + 이전 기간 점선(chart-2).
 * 선 굵기 2px, `null`에서 선을 끊는다(`connectNulls` 끔). 점은 고른 칸에만 두고(바탕색 고리 2px로 선 위에서도 보이게)
 * 고른 칸은 세로 hairline으로 표시한다.
 */
export function LineChart({ series, ticks, labels, format, tickStep = { every: 1 }, defaultIndex }: LineChartProps) {
  const count = ticks.length
  const shown: readonly LineSeries[] = format.hidden
    ? series.map((item) => ({
        ...item,
        tone: 'other',
        values: item.values.map((value) => (value === null ? null : HIDDEN_VALUE)),
      }))
    : series
  const scale = format.hidden
    ? HIDDEN_SCALE
    : valueScale(series.flatMap((item) => item.values.map((value) => value ?? 0)))
  const rows: LineRow[] = ticks.map((_, index) => {
    const row: LineRow = { key: String(index) }
    for (const item of shown) row[item.key] = item.values[index] ?? null
    return row
  })
  // 비교 계열을 먼저 그려 주 계열(선·점)이 위에 오게 한다.
  const drawOrder = shown.toReversed()

  return (
    <PlotFrame
      count={count}
      scale={scale}
      ticks={ticks}
      tickStep={tickStep}
      format={format}
      defaultIndex={defaultIndex}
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
        <PlotSurface>
          <RechartsLineChart data={rows} margin={{ top: 0, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <PlotAxes scale={scale} />
            <ReferenceLine x={String(active)} stroke="var(--color-muted-foreground)" strokeOpacity={0.6} />
            {drawOrder.map((item) => (
              <Line
                key={item.key}
                dataKey={item.key}
                type="linear"
                stroke={toneColor(item.tone)}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={item.line === 'dashed' ? '4 4' : undefined}
                dot={false}
                activeDot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
            ))}
            {drawOrder.map((item) => {
              const value = item.values[active] ?? null
              if (value === null) return null
              return (
                <ReferenceDot
                  key={item.key}
                  x={String(active)}
                  y={value}
                  // 반지름 6 = 채움 5 + 바탕색 고리(선 2px의 바깥 절반). 선 위에서도 점이 보인다.
                  r={6}
                  fill={toneColor(item.tone)}
                  stroke="var(--color-card)"
                  strokeWidth={2}
                />
              )
            })}
          </RechartsLineChart>
        </PlotSurface>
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
