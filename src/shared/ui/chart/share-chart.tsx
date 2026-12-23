import { lazy, Suspense, type ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'
import { useHideAmounts } from '@/shared/model/prefs-store'
import { Percent } from '@/shared/ui/amount'

import { TONE_FILL, type ChartTone } from './chart-tone'

/** 구성 차트의 범주색 순서(고정). 항목은 값 크기가 아니라 정해진 순서로 넘긴다: 값이 바뀌어도 같은 항목이 같은 색이다. */
export const SHARE_TONES = ['primary', 'comparison', 'third', 'fourth'] as const satisfies readonly ChartTone[]

export type ShareDatum = {
  key: string
  label: string
  value: number
  tone: ChartTone
  /** 이름 아래 작은 줄(예: "12건") */
  description?: ReactNode
}

type ShareChartProps = {
  data: readonly ShareDatum[]
  /** 줄 오른쪽 금액 글자(보통 `Amount`: 금액 숨김을 따른다) */
  renderValue: (value: number) => ReactNode
  /** `bar`: 한 줄 가로 막대 / `donut`: 도넛(가운데 `center`) */
  shape?: 'bar' | 'donut'
  center?: ReactNode
}

// 그림을 못 받아도(연결 끊김) 이름·비율·금액 줄은 그대로라 빈 자리로 둔다.
const SharePlot = lazy(() => import('./share-plot').catch(() => ({ default: () => null })))

/**
 * 구성(전체에서 차지하는 몫) 차트: 그림 + [색 점 · 이름 · 비율 · 금액] 줄. 줄이 범례·값 글자·표를 겸하므로 색만으로 구분하지 않고
 * 따로 [표로 보기]를 두지 않는다. 그림은 줄과 같은 내용이라 스크린리더에서 숨긴다.
 * 차트 라이브러리는 그림(`share-plot`)만 쓴다. 정산 탭은 이 파일을 직접 import한다(`shared/ui/chart` 묶음은 라이브러리를 함께 부른다).
 * 0원 이하 항목(취소가 더 많음)은 몫이 없어 그림에서 빠지고 줄에는 남는다.
 */
export function ShareChart({ data, renderValue, shape = 'bar', center }: ShareChartProps) {
  const hidden = useHideAmounts()
  const total = data.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  // 금액 숨김이면 조각을 모두 같은 크기의 중립색으로 그린다(몫으로도 크기를 짐작하지 못하게).
  const plotted = hidden ? data.map((item) => ({ ...item, value: 1, tone: 'other' as const })) : data

  return (
    // 도넛은 칸이 넉넉하면 줄 옆에, 좁으면(폰·큰 글씨) 위에 놓인다(부품 자기 폭 기준).
    <div className={cn('flex', shape === 'donut' ? 'flex-wrap items-center justify-center gap-6' : 'flex-col gap-4')}>
      {/* 도넛 크기는 가운데 글자와 맞물려 rem으로 커지고 카드 폭을 넘지 않는다. */}
      {shape === 'donut' ? (
        <div className="relative aspect-square w-[min(100%,10rem)] shrink-0">
          <Suspense>
            <SharePlot data={plotted} shape="donut" />
          </Suspense>
          {center && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-7 text-center">{center}</div>
          )}
        </div>
      ) : (
        <div className="relative h-4 overflow-hidden rounded-full bg-muted">
          {total > 0 && (
            <Suspense>
              <SharePlot data={plotted} shape="bar" />
            </Suspense>
          )}
        </div>
      )}

      <ul className={cn('flex flex-col gap-3', shape === 'donut' && 'min-w-0 flex-[1_1_13rem]')}>
        {data.map((item, index) => (
          <li key={item.key} className="flex flex-wrap items-baseline gap-x-2 text-sm tabular-nums">
            <span
              aria-hidden
              className={cn('size-2.5 shrink-0 rounded-[3px]', TONE_FILL[plotted[index]?.tone ?? item.tone])}
            />
            <span className="font-medium">{item.label}</span>
            <span className="text-muted-foreground">
              <Percent value={total > 0 ? Math.max(0, item.value) / total : 0} />
            </span>
            <span className="ml-auto font-semibold">{renderValue(item.value)}</span>
            {item.description && <span className="basis-full pl-[18px] text-muted-foreground">{item.description}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
