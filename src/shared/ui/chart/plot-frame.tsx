import {
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { CartesianGrid, XAxis, YAxis } from 'recharts'

import { cn } from '@/shared/lib/utils'

import { useChartCardIds } from './chart-card'
import { tickPriority, valueTicks, type TickPriority, type TickStep } from './chart-scale'
import { ChartContainer } from './chart'
import { NO_STYLE_CHART_CONFIG } from './chart-tone'

/**
 * 막대·선 차트가 같이 쓰는 틀: [읽기 줄] → [값 축 | 그림 영역] → [가로 눈금].
 * 그림 영역(눈금선·고른 칸 표시·막대·선)은 recharts가 그리고(`PlotSurface`), 값 축·가로 눈금 글자는 이 틀의 HTML이 그린다:
 * recharts 축은 SVG라 축 폭·높이가 px로 정해져 큰 글씨(rem)를 따라 자라지 않고, 눈금 줄이기를 컨테이너 쿼리(rem 폭)로 할 수 없다.
 * 그래서 recharts 축은 숨기고(여백 0) 그림 영역 = SVG 전체로 둔다. 칸(category) 수 `count`로 그림 영역을 똑같이 나누고
 * (recharts band 축), 막대·선의 점은 칸 가운데에 둔다(HTML 눈금 글자도 같은 칸 격자라 같은 자리).
 *
 * 높이: 그림 영역은 10rem이다. 차트는 글이 아니라 줄바꿈으로 늘어날 수 없어 높이가 필요하다. px가 아니라 rem이라
 * 큰 글씨에서는 글자와 함께 커진다(축 글자와 막대 비율이 유지된다).
 *
 * 값 읽기(툴팁 대신): 손가락·마우스를 칸 위에 두거나 키보드 ←/→로 칸을 옮기면 위 읽기 줄이 그 칸 값을 보여 준다.
 * 아무것도 고르지 않았으면 `defaultIndex`(보통 가장 큰 값)를 보여 줘 읽기 줄이 비지 않는다(높이가 튀지 않음).
 * 읽기 줄은 표·요약 문장의 보조다: 같은 값은 표 보기에 늘 있다.
 */

/**
 * 숨기는 눈금도 칸은 남긴다(`invisible`): `hidden`이면 격자 칸이 빠져 남은 글자가 앞 칸으로 몰린다.
 * `roomy`는 그림 영역이 14rem 이상일 때만 보인다: 360px 폰 기본 글자(약 15rem)에서는 보이고, 큰 글씨(약 12rem)에서는 숨는다.
 */
const PRIORITY_CLASS: Record<TickPriority, string> = {
  always: '',
  roomy: 'invisible @min-[14rem]/plot:visible',
  never: 'invisible',
}

/**
 * 눈금 글자는 기본 글자 흐름 하나다: 자기 칸 가운데에 두고, 칸보다 길면 몸 전체 규칙대로 띄어쓰기에서 줄을 바꾼다
 * ("Credit / card"). 한 낱말이 칸보다 넓으면 칸 양옆으로 고르게 넘친다(`flex justify-center`: 한쪽으로 쏠리지 않게).
 * 눈금 데이터나 폭·배율에 따라 배치를 나누지 않는다. 같은 이름은 읽기 줄·표 보기에 늘 있다.
 */
const TICK_CLASS = 'flex min-w-0 justify-center text-center leading-tight'

/**
 * 숫자 글자 만들기. 차트는 값이 금액인지 건수인지 모르고, 금액 숨김(`prefs.hideAmounts`)도 부르는 쪽이 정한다.
 * - `value`: 읽기 줄·표의 값(값이 없으면 `null`: 보통 "-")
 * - `axis`: 값 축 눈금(좁은 칸: "120만")
 * - `hidden`: 값을 숨기는 중. 막대·선을 모두 같은 높이의 중립색으로 그린다.
 */
export type ChartFormat = {
  hidden: boolean
  value: (value: number | null) => string
  axis: (value: number) => string
}

export type PlotFrameProps = {
  /** 칸 수(시간대 24, 요일 7, 날짜 28~31 …) */
  count: number
  /** 값 축 위 끝(`niceMax`로 맞춘 값) */
  top: number
  /** 칸마다 가로 눈금 글자(짧게: "12", "월") */
  ticks: readonly string[]
  tickStep: TickStep
  format: ChartFormat
  /** 처음·손을 뗐을 때 읽기 줄이 보여 줄 칸 */
  defaultIndex: number
  /** 칸 번호 → 읽기 줄 내용 */
  renderReadout: (index: number) => ReactNode
  /** 그림(`PlotSurface` 안 recharts 차트). 고른 칸을 받는다: 고른 칸 표시(막대는 칸 전체 옅은 띠, 선은 세로 hairline)도 그림이 그린다. */
  children: (active: number) => ReactNode
  /** 작은 추이(대표 카드): 값 축을 빼고 그림을 낮춘다. 값은 읽기 줄이 말한다. */
  compact?: boolean
  /** `ChartCard` 밖에서 쓸 때 그림의 접근성 이름(카드 안이면 카드 제목) */
  label?: string
}

export function PlotFrame({
  count,
  top,
  ticks,
  tickStep,
  format,
  defaultIndex,
  renderReadout,
  children,
  compact = false,
  label,
}: PlotFrameProps) {
  const ids = useChartCardIds()
  const [picked, setPicked] = useState<number | null>(null)
  const active = Math.min(picked ?? defaultIndex, count - 1)
  const columns: CSSProperties = { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    const index = Math.floor(((event.clientX - rect.left) / rect.width) * count)
    setPicked(Math.max(0, Math.min(count - 1, index)))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next =
      event.key === 'ArrowRight' || event.key === 'ArrowUp'
        ? active + 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
          ? active - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? count - 1
              : null
    if (next === null) return
    event.preventDefault()
    setPicked(Math.max(0, Math.min(count - 1, next)))
  }

  return (
    <div className="flex flex-col gap-3">
      {/* 값이 앞, 이름이 뒤(읽는 사람은 이미 무엇을 보는지 안다). 키보드로 옮기면 스크린리더가 읽는다. */}
      <div aria-live="polite" className="min-h-6 text-sm tabular-nums">
        {renderReadout(active)}
      </div>

      {/* 2×2 격자: [값 축 | 그림] / [빈칸 | 가로 눈금]. 값 축 높이가 그림 높이와 같아야 눈금선에 글자가 맞는다. */}
      <div className={cn('grid gap-y-2', !compact && 'grid-cols-[auto_minmax(0,1fr)] gap-x-2')}>
        {/* 값 축: 글자 가운데를 눈금선에 맞추려고 위아래로 줄 높이 절반(0.5rem, 글자 따라 커지므로 rem)씩 넘친다. */}
        <div
          aria-hidden
          className={cn(
            '-my-[0.5rem] flex-col-reverse justify-between text-right text-xs text-muted-foreground tabular-nums',
            compact ? 'hidden' : 'flex',
          )}
        >
          {valueTicks(top).map((value) => (
            <span key={value}>{format.axis(value)}</span>
          ))}
        </div>

        <div
          // 칸 하나를 고르는 범위 조작(←/→·Home·End)이라 ARIA slider다: 스크린리더가 화살표로 옮길 수 있음을 알린다.
          // 값은 칸 이름(가로 눈금)이고, 그 칸의 수치는 위 읽기 줄(aria-live)이 읽는다.
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-labelledby={ids?.titleId}
          aria-describedby={ids?.takeawayId}
          aria-valuemin={1}
          aria-valuemax={count}
          aria-valuenow={active + 1}
          aria-valuetext={ticks[active]}
          onPointerDown={pick}
          onPointerMove={pick}
          onPointerLeave={(event) => {
            // 마우스가 나가면 기본 칸으로. 손가락은 떼도 마지막 값을 남겨 둔다(떼는 순간 사라지면 읽을 수 없다).
            if (event.pointerType === 'mouse') setPicked(null)
          }}
          onKeyDown={onKeyDown}
          // 세로 스크롤은 그대로 두고 가로 움직임만 차트가 받는다.
          // 높이는 rem(10rem): 옆 값 축 글자가 이 높이 안에 늘어서므로 글자와 같이 커져야 큰 글씨에서 눈금 글자가 겹치지 않는다.
          className={cn('relative touch-pan-y rounded-sm', compact ? 'h-[4.5rem]' : 'h-[10rem]')}
        >
          {children(active)}
        </div>

        {!compact && <span aria-hidden />}
        {/* 눈금 줄의 폭 = 그림 폭. 이 폭을 rem으로 재서(컨테이너 쿼리) 눈금 수를 줄인다. */}
        <div aria-hidden className="@container/plot min-w-0">
          <div className="grid text-xs text-muted-foreground tabular-nums" style={columns}>
            {ticks.map((tick, index) => (
              <span
                key={index}
                className={cn(
                  TICK_CLASS,
                  PRIORITY_CLASS[tickPriority(index, tickStep)],
                  index === active && 'font-bold text-foreground',
                )}
              >
                {tick}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** 읽기 줄 한 계열: 짧은 표식 + 굵은 값 + 이름. */
export function ReadoutValue({ marker, value, label }: { marker?: ReactNode; value: string; label: string }) {
  return (
    // 표식·값은 붙여 두고(nowrap), 이름은 넘치면 다음 줄로(큰 글씨 영어에서 카드 밖으로 나가지 않게).
    <span className="inline-flex flex-wrap items-center gap-x-1.5">
      {marker}
      <span className="font-semibold whitespace-nowrap text-foreground">{value}</span>
      <span className="text-muted-foreground">{label}</span>
    </span>
  )
}

/**
 * recharts 그림 그릇(shadcn `ChartContainer`). `PlotFrame`의 그림 영역을 가득 채운다.
 * - `config`는 비워 둔다: 색 항목이 있으면 `ChartStyle`이 `<style>`을 넣어 CSP `style-src 'self'`에 막힌다(`chart-tone.ts`).
 * - `overflow-visible`: 맨 위 눈금선·위 끝 점이 SVG 가장자리에서 반쯤 잘리지 않게.
 * - 키보드·포커스는 `PlotFrame`의 그룹이 맡으므로 각 차트는 recharts 접근성 층(`accessibilityLayer`)을 끈다(포커스가 두 번 서지 않게).
 */
export function PlotSurface({ children }: { children: ComponentProps<typeof ChartContainer>['children'] }) {
  return (
    <ChartContainer
      aria-hidden
      config={NO_STYLE_CHART_CONFIG}
      // 처음 나타날 때만 짧게 떠오른다(움직임 줄이기면 바로). 값이 바뀔 때는 움직이지 않는다.
      className="absolute inset-0 aspect-auto duration-300 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 [&_.recharts-surface]:overflow-visible"
    >
      {children}
    </ChartContainer>
  )
}

/**
 * 그림 영역 공통 축·눈금선. 축은 숨긴다(글자는 `PlotFrame`의 HTML). 값 범위는 HTML 값 축과 같은 [0, top]이고
 * 가로 칸은 band 축이라 칸 폭이 HTML 눈금 격자(`repeat(count, 1fr)`)와 같다(선 차트도 band로 둬 점이 칸 가운데에 온다).
 */
export function PlotAxes({ top, grid = true }: { top: number; grid?: boolean }) {
  return (
    <>
      <XAxis dataKey="key" hide scale="band" allowDuplicatedCategory={false} />
      <YAxis hide domain={[0, top]} />
      {grid && <CartesianGrid vertical={false} horizontalValues={[...valueTicks(top)]} stroke="var(--chart-grid)" />}
    </>
  )
}
