import type { ReactNode } from 'react'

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
