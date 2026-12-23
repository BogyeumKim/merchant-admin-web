import type { ReactNode } from 'react'

import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Amount } from '@/shared/ui/amount'
import { Card } from '@/shared/ui/card'
import { coinMultipleIcon, magnifyingGlassIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { IconBadge, type BadgeIcon } from '@/shared/ui/icon-badge'
import { SampleBadge } from '@/shared/ui/sample-badge'
import { Separator } from '@/shared/ui/separator'
import { Skeleton, SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

/** 이름–값 목록(`dl`). 카드(`Card`) 안에 둔다. 큰 글씨에서 값이 넘치면 다음 줄로 내려간다(가로 스크롤 없음). */
export function DetailRows({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn('flex flex-col gap-3', className)}>{children}</dl>
}

type DetailRowProps = {
  label: ReactNode
  value: ReactNode
  /** 이름 아래 작은 보조 줄(예: "수수료 1,000원 + 부가세 100원") */
  hint?: ReactNode
  /** 합계 줄처럼 굵게 */
  strong?: boolean
}

/**
 * 첫 줄: 이름(왼쪽 회색) + 값(오른쪽). 보조 줄은 그 아래 왼쪽에 따로 둔다.
 * 보조 줄을 이름 칸 안에 넣으면 이름 칸이 넓어져 값이 아래로 떨어지므로, 줄 전체 폭(basis-full)의 별도 `dd`로 둔다.
 */
export function DetailRow({ label, value, hint, strong = false }: DetailRowProps) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
      <dt className={cn('min-w-0', strong ? 'text-base font-semibold' : 'text-base text-muted-foreground')}>{label}</dt>
      <dd
        className={cn(
          'ml-auto text-right tabular-nums',
          strong ? 'text-lg font-bold' : 'text-base font-medium text-foreground',
        )}
      >
        {value}
      </dd>
      {hint && <dd className="basis-full text-sm text-muted-foreground tabular-nums">{hint}</dd>}
    </div>
  )
}

/** 합계 줄 위의 구분선. */
export function DetailDivider() {
  return <Separator className="bg-separator" />
}

type DetailHeroProps = {
  /** 큰 금액 위 작은 이름(예: "입금액") */
  label: string
  /** 서버 계약 전 더미 값(선지급) */
  sample?: boolean
  /** 이름 위 그림 배지(목록 줄과 같은 상태 그림). 못 불러왔으면 상태를 몰라 동전. */
  icon?: BadgeIcon
  /** 못 불러왔으면 없음("-") */
  amount: number | undefined
  /** 금액 아래 상태(`SettlementStatusBadge` 등: 평상 상태는 회색 글자, 예외는 배지). 못 불러왔으면 없음. */
  status?: ReactNode
  /** 불러오지 못했을 때만 카드 맨 아래 다시 시도 줄(`LoadFailedRetry`). 상세라 "HH:mm 기준 ↻"는 두지 않는다. */
  retry?: ReactNode
  /** 구분선 아래 이름–값 줄(`DetailRow`) */
  children: ReactNode
}

/**
 * 상세 첫 카드(토스·SOL 상세): 이름 → 큰 금액 → 상태, 구분선 아래 이름–값 줄.
 * 정산 상세·선지급 상세가 같이 쓴다. 증빙·서류·계좌 같은 줄은 이 카드 아래 따로 이어서 둔다.
 */
export function DetailHero({
  label,
  icon = coinMultipleIcon,
  amount,
  status,
  retry,
  sample = false,
  children,
}: DetailHeroProps) {
  return (
    <Card>
      <div className="flex flex-col items-start gap-1">
        <div className="mb-3 flex items-start justify-between gap-4 self-stretch">
          <IconBadge icon={icon} size="lg" />
          {sample && <SampleBadge />}
        </div>
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {amount === undefined ? <Amount unavailable size="hero" /> : <Amount value={amount} size="hero" />}
        {status && <div className="self-stretch pt-1">{status}</div>}
      </div>
      <DetailDivider />
      <DetailRows>{children}</DetailRows>
      {retry}
    </Card>
  )
}

/**
 * 상세 첫 로딩: `DetailHero`와 같은 틀(이름 sm → hero 금액 → 상태, 구분선, 이름–값 base 줄)에 글자 줄 자리표시를 둔다.
 * 글자 줄은 `SkeletonText`라 큰 글씨에서도 데이터가 오기 전후 자리가 같다.
 */
export function DetailHeroSkeleton({ rows = 3 }: { rows?: number }) {
  const t = useT()
  return (
    <div role="status" aria-busy>
      <span className="sr-only">{t('common.loading')}</span>
      <Card aria-hidden>
        <div className="flex flex-col gap-1">
          <Skeleton className="mb-3 size-12" />
          <SkeletonText size="sm" className="w-16" />
          <SkeletonText size="3xl" className="w-1/2 leading-tight" />
          {/* 상태 글자(sm)는 블록 칸 안의 inline이라 줄 높이가 그 칸의 base 줄을 따른다. 그래서 자리표시도 base 줄. */}
          <div className="pt-1">
            <SkeletonText className="w-20" />
          </div>
        </div>
        <DetailDivider />
        <DetailRows>
          {Array.from({ length: rows }, (_, index) => (
            <div key={index} className="flex justify-between gap-4">
              <SkeletonText className="w-20" />
              <SkeletonText className="w-24" />
            </div>
          ))}
        </DetailRows>
      </Card>
    </div>
  )
}

/**
 * 상세를 못 불러왔을 때: 첫 카드 모양 그대로 이름만 두고 값 자리는 "-"(배치를 오류 화면으로 바꾸지 않는다).
 * 실패 알림·다시 부르기는 카드 맨 아래 `LoadFailedRetry`("불러오지 못했어요 [다시 시도]").
 */
export function DetailHeroUnavailable({
  label,
  rows,
  retry,
}: {
  label: string
  rows: readonly string[]
  retry: ReactNode
}) {
  return (
    <DetailHero label={label} amount={undefined} retry={retry}>
      {rows.map((row) => (
        <DetailRow key={row} label={row} value={<ValueUnavailable />} />
      ))}
    </DetailHero>
  )
}

/**
 * 없는 건(404: 기간이 지났거나 없는 id). 다시 불러와도 같아서 일시 실패("불러오지 못했어요")와 달리 빈 상태 안내만 한다
 * (거래 상세 `DetailError`의 404와 같은 모양·문구).
 */
export function DetailNotFound() {
  const t = useT()
  return (
    <Card padding="none">
      <EmptyState
        icon={magnifyingGlassIcon}
        title={t('settle.detail.notFound')}
        description={t('settle.detail.notFoundBody')}
      />
    </Card>
  )
}
