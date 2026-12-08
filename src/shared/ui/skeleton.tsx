import type { ReactNode } from 'react'

import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'

import { Card } from './card'
import { ListRow, RowList } from './list-row'

/**
 * 글자가 아닌 것의 자리표시(아이콘 타일·아바타 원·구분선·차트 영역). 크기는 px 단계 클래스(`size-10`, `h-px`)로 준다:
 * 아이콘·여백처럼 큰 글씨에서도 그대로다. 글자 줄을 대신할 때는 `SkeletonText`를 쓴다(글자와 같이 커져야 로딩 뒤 자리가 같다).
 * 움직임 줄이기 설정이면 깜빡이지 않는다.
 */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('rounded-md bg-muted motion-safe:animate-pulse', className)} />
}

/** 앱 글자 단계(index.css). xl은 쓰지 않는다. */
const TEXT_SIZE = {
  '3xl': 'text-3xl',
  '2xl': 'text-2xl',
  lg: 'text-lg',
  base: 'text-base',
  sm: 'text-sm',
  xs: 'text-xs',
} as const

/**
 * 글자 한 줄 자리표시. 바깥 칸은 그 글자 크기의 줄 높이(`h-text-line` = `1lh`, 옛 WebView는 1.5em)와 같고, 안쪽 막대는 글자 몸통 높이(0.8em)로 세로 가운데다.
 * 그래서 앱 글꼴 배율(루트 font-size)이 바뀌어도 대신하는 글자 한 줄과 높이가 같아 로딩 전후로 배치가 튀지 않는다.
 * `size`는 대신하는 글자의 크기. 그 글자가 `leading-*`을 따로 쓰면(예: hero 금액 `leading-tight`) `className`에 같이 준다.
 * 폭·여백도 `className`으로 준다. `span`(block)이라 `p`·`h2`·`ListRow` 칸 안에도 그대로 넣을 수 있다.
 */
export function SkeletonText({ size = 'base', className }: { size?: keyof typeof TEXT_SIZE; className?: string }) {
  return (
    <span aria-hidden className={cn('flex h-text-line items-center', TEXT_SIZE[size], className)}>
      <span className="h-[0.8em] w-full rounded-md bg-muted motion-safe:animate-pulse" />
    </span>
  )
}

/**
 * 글자를 이미 아는 자리의 자리표시(정적 카탈로그의 메뉴 제목·키워드처럼 글자는 정해져 있고 그 행의 상태만 기다릴 때).
 * 실제 글자를 투명하게 두고 줄마다 회색 막대를 칠한다(`box-decoration-break`): 줄바꿈·줄 수가 실제 글자와 같아
 * 응답 뒤 자리가 바뀌지 않는다. 길이를 모르는 글자(서버 값)는 `SkeletonText`.
 */
export function SkeletonInline({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="rounded-md bg-muted [box-decoration-break:clone] text-transparent motion-safe:animate-pulse"
    >
      {children}
    </span>
  )
}

/**
 * 목록 첫 로딩(`isPending`): 실제 `ListRow`에 자리표시를 채워 그린다(제목 base · 보조 줄 sm · 오른쪽 값 base).
 * 실제 행에 없는 칸(아이콘·보조 줄·오른쪽 값)은 끈다: 없는 값 막대가 보였다가 사라지면 내용과 모양이 달라 보인다.
 * 행 여백·최소 높이·큰 글씨의 좁은 행 배치(아이콘 숨김, 값이 제목 아래로)가 실제 행과 같아 데이터가 와도 자리가 흔들리지 않는다.
 * 캐시가 있으면 TanStack Query가 바로 데이터를 주므로 다시 들어올 때는 보이지 않는다.
 */
export function ListSkeleton({
  rows = 5,
  icon = true,
  description = true,
  value = true,
}: {
  rows?: number
  icon?: boolean
  /** 실제 행에 보조 줄이 없으면 false(FAQ 질문 줄). */
  description?: boolean
  /** 실제 행에 오른쪽 값이 없으면 false(공지·약관·가맹점 목록처럼 제목 + 보조 줄 + 화살표). */
  value?: boolean
}) {
  const t = useT()
  return (
    <div role="status" aria-busy>
      <span className="sr-only">{t('common.loading')}</span>
      <Card aria-hidden padding="list">
        <RowList inset={icon ? 'icon' : 'none'}>
          {Array.from({ length: rows }, (_, index) => (
            <li key={index}>
              <ListRow
                leading={icon ? <Skeleton className="size-10" /> : undefined}
                title={<SkeletonText className="w-36" />}
                description={description ? <SkeletonText size="sm" className="w-24" /> : undefined}
                value={value ? <SkeletonText className="w-16" /> : undefined}
              />
            </li>
          ))}
        </RowList>
      </Card>
    </div>
  )
}
