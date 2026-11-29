import type { ReactNode } from 'react'

import { groupByDay } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'

import { Card } from './card'
import { DateGroupHeader } from './date-group-header'
import { RowList } from './list-row'

type DayGroupedListProps<T> = {
  /** 서버 정렬(최신순) 그대로의 항목. 같은 한국 날짜끼리 묶는다(`groupByDay`). */
  items: readonly T[]
  /** 묶음 기준 시각(ISO). 서버 정렬과 같은 값이어야 한다. */
  getTime: (item: T) => string
  getKey: (item: T) => string
  /** 한 행. 보통 `ListRow`. `li`는 이 부품이 감싼다. */
  renderRow: (item: T) => ReactNode
  /** 날짜 묶음 제목 오른쪽 요약(그날 건수·합계). */
  daySummary?: (dateKey: string) => ReactNode
  /** 행 구분선 시작 위치(`RowList`). 아이콘 배지가 있는 행이면 `icon`. 기본 `none`. */
  inset?: 'icon' | 'none'
  /** 필터를 바꾸는 동안(`isPlaceholderData`) 이전 목록을 흐리게 남겨 둔다. */
  busy?: boolean
  /** 마지막 묶음 아래. 보통 `LoadMoreFooter`. */
  footer?: ReactNode
}

/**
 * 날짜별로 묶은 목록 틀: [날짜 제목(`DateGroupHeader`) + 카드 하나(`RowList`)] 반복 + 하단(`footer`).
 * 도메인 타입은 모르고 항목을 꺼내는 함수만 받는다. 첫 로딩·빈 상태·전체 오류는 화면이 따로 그린다.
 */
export function DayGroupedList<T>({
  items,
  getTime,
  getKey,
  renderRow,
  daySummary,
  inset = 'none',
  busy = false,
  footer,
}: DayGroupedListProps<T>) {
  const groups = groupByDay(items, getTime)

  return (
    <div
      aria-busy={busy}
      className={cn('flex flex-col gap-6 transition-opacity motion-reduce:transition-none', busy && 'opacity-60')}
    >
      {groups.map((group) => (
        <section key={group.dateKey} className="flex flex-col gap-2">
          <DateGroupHeader dateKey={group.dateKey} summary={daySummary?.(group.dateKey)} />
          <Card padding="list">
            <RowList inset={inset}>
              {group.items.map((item) => (
                <li key={getKey(item)}>{renderRow(item)}</li>
              ))}
            </RowList>
          </Card>
        </section>
      ))}
      {footer}
    </div>
  )
}
