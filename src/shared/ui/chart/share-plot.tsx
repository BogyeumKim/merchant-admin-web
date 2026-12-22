import type { ReactNode } from 'react'
import { Bar, BarChart, Pie, PieChart, XAxis, YAxis } from 'recharts'

import { ChartContainer } from './chart'
import { NO_STYLE_CHART_CONFIG, toneColor } from './chart-tone'
import type { ShareDatum } from './share-chart'

/** 조각 사이 틈 2px(카드 면 색 선으로 가른다). */
const GAP_PX = 2

/** `ShareChart`의 그림. 차트 라이브러리를 늦게 받으려고 파일을 나눴다(정산 탭 첫 화면에 구성 막대가 있다). */
export default function SharePlot({ data, shape }: { data: readonly ShareDatum[]; shape: 'bar' | 'donut' }): ReactNode {
  const shown = data.filter((item) => item.value > 0)
  const total = shown.reduce((sum, item) => sum + item.value, 0)
  return (
    <ChartContainer
      aria-hidden
      config={NO_STYLE_CHART_CONFIG}
      className="absolute inset-0 aspect-auto duration-300 motion-safe:animate-in motion-safe:fade-in"
    >
      {shape === 'donut' ? (
        <PieChart accessibilityLayer={false}>
          <Pie
            data={shown.map((item) => ({ key: item.key, value: item.value, fill: toneColor(item.tone) }))}
            dataKey="value"
            nameKey="key"
            innerRadius="68%"
            outerRadius="100%"
            startAngle={90}
            endAngle={-270}
            stroke="var(--card)"
            strokeWidth={shown.length > 1 ? GAP_PX : 0}
            isAnimationActive={false}
          />
        </PieChart>
      ) : (
        <BarChart
          layout="vertical"
          data={[Object.fromEntries(shown.map((item) => [item.key, item.value]))]}
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
          barCategoryGap={0}
          accessibilityLayer={false}
        >
          <XAxis type="number" hide domain={[0, total]} />
          <YAxis type="category" hide />
          {shown.map((item) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              stackId="share"
              fill={toneColor(item.tone)}
              stroke="var(--card)"
              strokeWidth={shown.length > 1 ? GAP_PX : 0}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      )}
    </ChartContainer>
  )
}
