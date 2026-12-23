import { Bar, BarChart as RechartsBarChart, Rectangle, ReferenceArea, type BarShapeProps } from 'recharts'

import { HIDDEN_SCALE, HIDDEN_VALUE, valueScale, type TickStep } from './chart-scale'
import { toneColor } from './chart-tone'
import { PlotAxes, PlotFrame, PlotSurface, ReadoutValue, type ChartFormat } from './plot-frame'

export type BarDatum = {
  key: string
  /** 가로 눈금 글자(짧게: "12", "월") */
  tick: string
  /** 읽기 줄 이름(길게: "12시", "월요일") */
  label: string
  /** 값이 없으면(아직 오지 않은 날 등) `null`: 막대를 그리지 않는다. */
  value: number | null
}

type BarChartProps = {
  data: readonly BarDatum[]
  /** 강조할 막대(보통 가장 큰 값). 나머지는 같은 계열의 옅은 색: 요약 문장이 말하는 막대가 바로 보인다. */
  highlightIndex: number
  /** 값·축 글자(금액 숨김 등은 부르는 쪽이 정한다) */
  format: ChartFormat
  tickStep?: TickStep
  /** 값 축 없는 낮은 추이(대표 카드) */
  compact?: boolean
  /** `ChartCard` 밖에서 쓸 때 그림의 접근성 이름 */
  label?: string
}

/**
 * 막대 최대 폭(px). 칸이 넓어도 막대가 굵어지지 않고, 좁으면 칸을 거의 채운다.
 * 칸 안 틈은 양옆 1px씩(recharts `barCategoryGap`은 칸 양쪽에 붙는다): 이웃 막대 사이가 2px.
 */
const MAX_BAR_PX = 24
const BAR_SIDE_GAP_PX = 1

/**
 * 세로 막대(한 계열). 막대는 칸 폭을 다 채우지 않고 최대 24px, 칸 사이 2px 틈, 위 끝만 둥글게(4px), 기준선에서 자란다.
 * 숫자는 막대마다 쓰지 않는다: 요약 문장 + 읽기 줄 + 표 보기가 값을 맡는다.
 * 고른 칸은 칸 전체 옅은 띠(`ReferenceArea`, 막대 뒤)로 표시한다. 막대가 없는 칸(0원·값 없음)은 띠가 가장 큰 막대처럼
 * 보이므로 두지 않고, 틀이 굵게 하는 가로 눈금 글자로만 알린다.
 */
export function BarChart({
  data: values,
  highlightIndex,
  format,
  tickStep = { every: 1 },
  compact,
  label,
}: BarChartProps) {
  const data = format.hidden
    ? values.map((datum) => ({ ...datum, value: datum.value === null ? null : HIDDEN_VALUE }))
    : values
  const amounts = data.map((datum) => datum.value ?? 0)
  const peak = Math.max(0, ...amounts)
  // 값 축이 없는 작은 추이는 반올림한 끝이 필요 없다: 가장 큰 막대가 높이를 다 쓴다.
  const scale = format.hidden
    ? HIDDEN_SCALE
    : compact && peak > 0
      ? { bottom: Math.min(0, ...amounts), top: peak }
      : valueScale(amounts)

  return (
    <PlotFrame
      count={data.length}
      scale={scale}
      ticks={data.map((datum) => datum.tick)}
      tickStep={tickStep}
      format={format}
      compact={compact}
      label={label}
      defaultIndex={highlightIndex}
      renderReadout={(index) => {
        const datum = data[index]
        return datum && <ReadoutValue value={format.value(datum.value)} label={datum.label} />
      }}
    >
      {(active) => (
        <PlotSurface>
          <RechartsBarChart
            data={data}
            margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
            barCategoryGap={BAR_SIDE_GAP_PX}
            accessibilityLayer={false}
          >
            <PlotAxes scale={scale} grid={!compact} />
            {data[active]?.value ? (
              <ReferenceArea
                x1={data[active].key}
                x2={data[active].key}
                fill="var(--muted)"
                fillOpacity={1}
                radius={4}
                // 마지막 칸은 끝 좌표가 소수점 오차로 그림 범위를 살짝 넘어 기본값('discard')이면 띠가 사라진다.
                ifOverflow="visible"
              />
            ) : null}
            <Bar
              dataKey="value"
              maxBarSize={MAX_BAR_PX}
              isAnimationActive={false}
              shape={({ x, y, width, height, index }: BarShapeProps) => (
                <Rectangle
                  x={x}
                  y={y}
                  width={width}
                  height={height}
                  radius={[4, 4, 0, 0]}
                  fill={toneColor(format.hidden ? 'other' : index === highlightIndex ? 'primary' : 'primaryMuted')}
                />
              )}
            />
          </RechartsBarChart>
        </PlotSurface>
      )}
    </PlotFrame>
  )
}
