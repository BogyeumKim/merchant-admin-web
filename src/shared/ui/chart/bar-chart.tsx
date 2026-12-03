import { cn } from '@/shared/lib/utils'

import { niceMax, toPercent, type TickStep } from './chart-scale'
import { TONE_FILL } from './chart-tone'
import { PlotFrame, ReadoutValue, type ChartFormat } from './plot-frame'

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
}

/**
 * 세로 막대(한 계열). 막대는 칸 폭을 다 채우지 않고 최대 1.5rem, 칸 사이 2px 틈, 위 끝만 둥글게(4px), 기준선에서 자란다.
 * 숫자는 막대마다 쓰지 않는다: 요약 문장 + 읽기 줄 + 표 보기가 값을 맡는다.
 */
export function BarChart({ data, highlightIndex, format, tickStep = { every: 1 } }: BarChartProps) {
  const top = niceMax(Math.max(0, ...data.map((datum) => datum.value ?? 0)))

  return (
    <PlotFrame
      count={data.length}
      top={top}
      ticks={data.map((datum) => datum.tick)}
      tickStep={tickStep}
      format={format}
      defaultIndex={highlightIndex}
      cursor="band"
      renderReadout={(index) => {
        const datum = data[index]
        return datum && <ReadoutValue value={format.value(datum.value)} label={datum.label} />
      }}
    >
      {() => (
        <div
          aria-hidden
          className="absolute inset-0 grid"
          style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
        >
          {data.map((datum, index) => (
            <div key={datum.key} className="flex items-end justify-center px-px">
              {datum.value !== null && datum.value > 0 && (
                <div
                  className={cn(
                    'w-full max-w-6 rounded-t-[0.25rem]',
                    TONE_FILL[index === highlightIndex ? 'primary' : 'primaryMuted'],
                  )}
                  style={{ height: `${toPercent(datum.value, top)}%` }}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </PlotFrame>
  )
}
