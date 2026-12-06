import type { ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'

/**
 * "22:59 · *2628 · 2개월"처럼 가운뎃점으로 잇는 보조 줄. 글자를 한 문자열로 이어 붙이면 줄바꿈이 토큰 가운데나
 * 점 바로 뒤에서 일어나 다음 줄이 "· 2개월"로 시작한다. 여기서는
 * - 토큰마다 한 덩이(flex 항목)라 자리가 모자라면 토큰 단위로 다음 줄로 넘어간다(한 줄보다 긴 토큰만 안에서 꺾인다).
 * - 점은 각 토큰 앞 `::before`(폭 1em)로 그리고, 안쪽 줄을 그 폭만큼 왼쪽으로 당긴 뒤 바깥에서 잘라
 *   모든 줄의 첫 점이 보이지 않는다. 그래서 줄 맨 앞에 점이 남지 않는다.
 *   점은 대체 글자를 비워(`content: '·' / ''`) 스크린리더가 읽지 않는다(토큰은 따로 읽힌다).
 * 빈 값(`null`·`false`·`''`)은 빼므로 사용처가 조건부 토큰을 그대로 넘기면 된다. 우선순위가 높은 토큰을 앞에 둔다.
 */
export function MetaLine({ items, className }: { items: readonly ReactNode[]; className?: string }) {
  const parts = items.filter((item) => item !== null && item !== undefined && item !== false && item !== '')
  return (
    <span className={cn('block overflow-hidden', className)}>
      <span className="-ml-[1em] flex flex-wrap">
        {parts.map((part, index) => (
          <span
            // 토큰 순서는 바뀌지 않는 고정 목록이라 순번 키로 충분하다.
            key={index}
            // 토큰을 flex로 두어 점(::before)을 글자 흐름 밖 칸으로 뺀다: 한 줄보다 긴 토큰이 안에서 꺾여도 이어지는 줄이
            // 점 칸 오른쪽에서 시작해 잘리지 않는다(inline 점이면 둘째 줄이 1em 왼쪽에서 시작해 바깥에서 잘렸다).
            className="flex min-w-0 before:w-[1em] before:shrink-0 before:text-center before:content-['·'_/_'']"
          >
            {part}
          </span>
        ))}
      </span>
    </span>
  )
}
