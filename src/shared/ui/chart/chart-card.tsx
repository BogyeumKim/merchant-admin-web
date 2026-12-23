import { createContext, use, useId, useState, type ReactNode } from 'react'
import { Table24Regular } from '@fluentui/react-icons/headless/svg/table'

import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'

import { Button } from '../button'
import { Card, CardTitle } from '../card'
import { Skeleton, SkeletonText } from '../skeleton'

import { TONE_FILL, TONE_STROKE, type ChartTone, type LineStyle } from './chart-tone'

/** 카드 제목·요약 문장 id. 안쪽 차트가 그림 영역의 접근성 이름·설명으로 쓴다(제목을 두 번 넘기지 않게). */
type ChartCardIds = { titleId: string; takeawayId: string }
const ChartCardContext = createContext<ChartCardIds | null>(null)

export const useChartCardIds = () => use(ChartCardContext)

/** 표 보기 데이터. 첫 열은 행 제목(시간·요일·날짜), 나머지는 값 글자(이미 포맷한 것). */
export type ChartTable = {
  columns: readonly string[]
  rows: readonly { key: string; cells: readonly string[] }[]
}

type ChartCardProps = {
  title: string
  /** 한 줄 요약(예: "가장 매출이 많은 시간은 12시예요"). 제목 바로 아래 굵게 둔다: 차트를 읽지 않아도 답이 보이게. */
  takeaway: ReactNode
  /** 계열이 둘 이상일 때만(`ChartLegend`). 한 계열이면 제목이 무엇을 그렸는지 말한다. */
  legend?: ReactNode
  /** 같은 값을 표로. 기본은 화면에서 숨기고(스크린리더는 읽음) [표로 보기]를 누르면 보인다. 값이 이미 다 보이는 구성 차트는 뺀다. */
  table?: ChartTable
  children: ReactNode
  className?: string
}

/**
 * 차트 카드 하나 = 제목 → 요약 한 줄 → (범례) → 차트 → [표로 보기]. 새 차트 메뉴는 이 카드에 `BarChart`·`LineChart`를 넣어 만든다.
 * 요약 문장이 주인공이고 차트는 근거다(캐시노트·토스 리포트처럼 "가장 많은 시간: 12시"를 먼저 말한다).
 * 표는 늘 DOM에 있어 스크린리더가 정확한 값을 읽을 수 있고, 눈으로 정확한 값이 필요하면 표를 펼친다
 * (작은 막대 위에 숫자를 다 쓰지 않는다).
 */
export function ChartCard({ title, takeaway, legend, table, children, className }: ChartCardProps) {
  const t = useT()
  const titleId = useId()
  const takeawayId = useId()
  const tableId = useId()
  const [tableOpen, setTableOpen] = useState(false)

  return (
    <ChartCardContext value={{ titleId, takeawayId }}>
      <Card className={cn('gap-5', className)}>
        <div className="flex flex-col gap-1">
          <CardTitle id={titleId}>{title}</CardTitle>
          <p id={takeawayId} className="text-base font-semibold break-words">
            {takeaway}
          </p>
        </div>
        {legend}
        {children}
        {table && (
          <div className="flex flex-col gap-3">
            <Button
              variant="ghost"
              size="sm"
              // 아이콘 왼쪽 끝을 카드 글자 줄에 맞춘다(버튼 안쪽 여백 12만큼 당김).
              className="-ml-3 self-start"
              aria-expanded={tableOpen}
              aria-controls={tableId}
              onClick={() => setTableOpen((open) => !open)}
            >
              <Table24Regular className="size-icon-20" data-icon="inline-start" aria-hidden />
              {t(tableOpen ? 'chart.hideTable' : 'chart.showTable')}
            </Button>
            <div id={tableId} className={cn(!tableOpen && 'sr-only')}>
              <DataTable caption={title} table={table} />
            </div>
          </div>
        )}
      </Card>
    </ChartCardContext>
  )
}

/**
 * 차트 카드 첫 로딩 자리표시. `ChartCard` + 차트(`PlotFrame`)와 같은 줄·간격이다: 제목(lg) → 요약(base) → 읽기 줄(sm, 최소 24)
 * → [값 축 | 그림 10rem] / 가로 눈금(xs) → [표로 보기](44). 화면이 합계 카드 자리표시만 두면 데이터가 온 순간 아래로 차트 카드가
 * 한꺼번에 생겨 배치가 튄다. 글자 자리는 `SkeletonText`라 큰 글씨에서도 실제 카드와 높이가 같다.
 */
export function ChartCardSkeleton({ className }: { className?: string }) {
  return (
    <Card aria-hidden className={cn('gap-5', className)}>
      <div className="flex flex-col gap-1">
        <SkeletonText size="lg" className="w-28" />
        <SkeletonText className="w-3/5" />
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex min-h-6 items-center">
          <SkeletonText size="sm" className="w-32" />
        </div>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-2">
          <SkeletonText size="xs" className="w-8 self-start" />
          <Skeleton className="h-[10rem] rounded-sm" />
          <span />
          <SkeletonText size="xs" />
        </div>
      </div>
      <div className="flex min-h-11 items-center">
        <SkeletonText size="sm" className="w-24" />
      </div>
    </Card>
  )
}

/**
 * 표로 보기. 금액 칸은 안에서 끊지 않는다(`whitespace-nowrap`): "₩22,725,63 / 0"처럼 숫자 가운데서 꺾이거나 카드 밖으로
 * 잘리지 않게(2026-12-07 기기 점검, 200% 글씨). 칸이 좁아(컨테이너 16rem 미만 = 큰 글씨 폰) 열이 다 들어가지 않으면
 * 행 제목 한 줄 + 값마다 "열 이름 — 값" 줄로 바꾼다(`DetailList`와 같은 모양, 머리 줄이 숨으므로 열 이름을 값 줄에 둔다).
 * 값이 한 줄에 안 들어가면 값 전체가 다음 줄 오른쪽으로 내려간다. 폭은 rem 컨테이너 쿼리로만 가른다(표마다 분기 없음).
 */
function DataTable({ caption, table }: { caption: string; table: ChartTable }) {
  return (
    <div className="@container">
      <table className="w-full text-sm tabular-nums @max-[16rem]:block">
        <caption className="sr-only">{caption}</caption>
        <thead className="@max-[16rem]:sr-only">
          <tr className="border-b border-separator text-muted-foreground">
            {table.columns.map((column, index) => (
              <th key={column} scope="col" className={cn('py-2 font-medium', index === 0 ? 'text-left' : 'text-right')}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="@max-[16rem]:block">
          {table.rows.map((row) => (
            <tr
              key={row.key}
              className="border-b border-separator last:border-b-0 @max-[16rem]:flex @max-[16rem]:flex-wrap @max-[16rem]:items-baseline @max-[16rem]:justify-between @max-[16rem]:gap-x-3 @max-[16rem]:gap-y-1 @max-[16rem]:py-2"
            >
              {row.cells.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row" className="py-2 text-left font-medium @max-[16rem]:py-0">
                    {cell}
                  </th>
                ) : (
                  <td
                    key={index}
                    className="py-2 pl-3 text-right whitespace-nowrap @max-[16rem]:flex @max-[16rem]:basis-full @max-[16rem]:flex-wrap @max-[16rem]:justify-between @max-[16rem]:gap-x-3 @max-[16rem]:p-0"
                  >
                    {/* 표 모양에서는 머리 줄이 열 이름을 말하므로 숨긴다(display:none이라 스크린리더도 두 번 읽지 않는다). */}
                    <span className="hidden whitespace-normal text-muted-foreground @max-[16rem]:inline">
                      {table.columns[index]}
                    </span>
                    <span className="ml-auto">{cell}</span>
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export type LegendItem = { label: string; tone: ChartTone; line?: LineStyle }

/**
 * 범례(계열 둘 이상일 때). 표식은 그림과 같은 모양: 선 차트면 실선·점선 짧은 선, 막대면 네모.
 * 글자는 글자 색(계열 색으로 칠하지 않는다: 밝은 계열 색은 글자로 읽기 어렵다).
 */
export function ChartLegend({ items }: { items: readonly LegendItem[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-2">
          {item.line ? (
            <svg className="h-2 w-5 shrink-0 overflow-visible" viewBox="0 0 20 8" aria-hidden>
              <line
                x1="1"
                y1="4"
                x2="19"
                y2="4"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={item.line === 'dashed' ? '4 4' : undefined}
                className={TONE_STROKE[item.tone]}
              />
            </svg>
          ) : (
            <span className={cn('size-2.5 shrink-0 rounded-[2px]', TONE_FILL[item.tone])} aria-hidden />
          )}
          {item.label}
        </li>
      ))}
    </ul>
  )
}
