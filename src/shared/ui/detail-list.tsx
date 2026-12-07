import type { ReactNode } from 'react'

import { Card } from './card'
import { SkeletonText } from './skeleton'

export type DetailListItem = {
  label: string
  value: ReactNode
  /** 이름 아래 작은 보조 줄(예: "부가세 별도"). 값 칸을 좁히지 않게 줄 전체 폭으로 따로 둔다. */
  hint?: ReactNode
}

/**
 * 읽기 전용 "이름 — 값" 목록(`dl`). 이름은 왼쪽 회색, 값은 오른쪽. 한 줄에 안 들어가면(좁은 화면·큰 글씨) 값이
 * 다음 줄 오른쪽으로 내려간다(가로 스크롤·말줄임 없음). `Section padding="list"`나 `Card padding="list"` 안에 둔다.
 * 거래 상세의 `DetailList`(entities/transaction)와 같은 모양이고, 도메인과 무관한 화면(정산 계좌, 앱 정보 등)이 쓴다.
 */
export function DetailList({ items }: { items: readonly DetailListItem[] }) {
  return (
    <dl className="flex flex-col">
      {items.map((item) => (
        <div key={item.label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-6 py-3">
          <dt className="text-base text-muted-foreground">{item.label}</dt>
          <dd className="ml-auto min-w-0 text-right text-base font-medium break-words tabular-nums">{item.value}</dd>
          {item.hint && <dd className="basis-full text-sm text-muted-foreground">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  )
}

/**
 * 묶음 하나(`Section` 모양: 카드 위 작은 회색 제목 + 목록 카드)의 첫 로딩. 제목은 sm, 줄은 위 `DetailList`와 같은 여백에
 * 이름·값 base 글자 줄이라 데이터가 와도 줄 높이가 같다(값이 길어 다음 줄로 내려가는 줄은 미리 알 수 없다).
 */
export function DetailSectionSkeleton({ rows }: { rows: number }) {
  return (
    <div aria-hidden className="flex flex-col gap-2">
      <SkeletonText size="sm" className="mx-1 w-20" />
      <Card padding="list">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex justify-between gap-4 px-6 py-3">
            <SkeletonText className="w-20" />
            <SkeletonText className="w-28" />
          </div>
        ))}
      </Card>
    </div>
  )
}
