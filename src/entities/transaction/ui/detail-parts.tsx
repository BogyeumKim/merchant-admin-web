import { useEffect, useState, type ReactNode } from 'react'
import { Checkmark24Filled } from '@fluentui/react-icons/headless/svg/checkmark'
import { Copy24Regular } from '@fluentui/react-icons/headless/svg/copy'

import type { ApiError } from '@/shared/api'
import { useT } from '@/shared/i18n'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { magnifyingGlassIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { IconBadge, type BadgeIcon } from '@/shared/ui/icon-badge'
import { LoadFailedRetry } from '@/shared/ui/load-failed-retry'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'
import { DetailSectionSkeleton } from '@/shared/ui/detail-list'
import { SampleBadge } from '@/shared/ui/sample-badge'
import { Skeleton, SkeletonText } from '@/shared/ui/skeleton'
import { ToolIcon } from '@/shared/ui/tool-icon'

/**
 * 거래 탭 상세 화면(거래·실패·취소 요청·현금영수증·발송 건) 공통 조각.
 * 맨 위 카드에 금액을 크게, 아래 묶음 카드에 "항목 이름 — 값" 줄을 둔다. 상세에는 "HH:mm 기준 ↻"를 두지 않는다(토스 상세):
 * 불러오지 못했을 때만 맨 위 카드 맨 아래에 [다시 시도](`LoadFailedRetry`)가 나타난다.
 * 상태는 큰 금액 아래 한 번만 둔다(`StatusMark`). 아래 이름–값 줄에 "상태"를 또 쓰지 않는다.
 */

/** 다시 시도 자리에 필요한 것만. 상세 조회 훅(`useQuery`) 결과를 그대로 넘긴다. */
export type DetailQuery = {
  isFetching: boolean
  isError: boolean
  error: ApiError | null
  refetch: () => Promise<unknown>
}

/** 불러오지 못했을 때만 보이는 다시 시도 줄(값이 있는 채 다시 받기가 실패해도 같은 자리). */
function DetailRetry({ query }: { query: DetailQuery }) {
  if (!query.isError) return null
  return (
    <LoadFailedRetry
      className="pt-2"
      error={query.error}
      retrying={query.isFetching}
      onRetry={() => void query.refetch()}
    />
  )
}

type DetailHeroProps = {
  /**
   * 금액 위 작은 글자. 거래 계열(거래·실패·취소 요청)은 늘 가맹점 상호다: 토스 거래 상세가 "상호 + 큰 금액"으로 시작하고,
   * 여러 가맹점 계정은 어느 가맹점 건인지가 먼저 필요하며, 상호는 세 화면 모두에 있는 값이다(취소 요청에는 상품명이 없다).
   * 상호를 위에 쓴 화면은 아래 줄에 "가맹점"을 다시 쓰지 않는다. 거래가 아닌 화면은 그 화면의 대상 이름
   * (결제 요청 = 상품명, 가맹점 값 없음 / 현금영수증 = 용도)을 쓴다.
   */
  caption: string
  amount: number
  canceled?: boolean
  /** 금액 아래 줄(상태 배지, 부분취소 금액 등) */
  children?: ReactNode
  /** 이름 위 그림 배지. 목록 줄과 같은 아이콘·색이라 방금 누른 건임을 알아본다(장식). */
  icon: BadgeIcon
  /** 서버 계약 전 더미 값이면 "예시 자료" */
  sample?: boolean
  /** 실패하면 맨 아래 다시 시도 줄. */
  query: DetailQuery
}

export function DetailHero({ caption, amount, canceled = false, children, icon, sample, query }: DetailHeroProps) {
  return (
    <Card className="gap-2">
      <div className="mb-2 flex items-start justify-between gap-4">
        <IconBadge icon={icon} size="lg" />
        {sample && <SampleBadge />}
      </div>
      <p className="text-sm text-muted-foreground">{caption}</p>
      <Amount size="hero" value={amount} canceled={canceled} />
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      <DetailRetry query={query} />
    </Card>
  )
}

/** `key`: 이름이 겹칠 수 있는 줄(같은 종류 이력이 여러 번)만 넘긴다. 없으면 이름이 키다. */
export type DetailItem = { label: string; value: ReactNode; key?: string }

/**
 * 항목 목록(`dl`). 이름은 왼쪽 회색, 값은 오른쪽. 큰 글씨에서 한 줄에 안 들어가면 값이 다음 줄로 내려간다.
 * `Section padding="list"` 안에 둔다.
 */
export function DetailList({ items }: { items: readonly (DetailItem | false | null)[] }) {
  return (
    <dl className="flex flex-col">
      {items.map(
        (item) =>
          item && (
            <div
              key={item.key ?? item.label}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-6 py-3"
            >
              <dt className="text-base text-muted-foreground">{item.label}</dt>
              <dd className="ml-auto min-w-0 text-right text-base font-medium break-words tabular-nums">
                {item.value}
              </dd>
            </div>
          ),
      )}
    </dl>
  )
}

/**
 * 값 + [복사](승인번호처럼 카드사·고객센터에 불러 줘야 하는 값). 아이콘 버튼은 44px이지만 줄 높이를 늘리지 않게 위아래를 당긴다.
 * 복사되면 2초 동안 아이콘이 ✓, 버튼 이름이 "복사했어요"가 되고 스크린리더에도 알린다(토스트 없이 그 자리에서).
 * 클립보드를 쓸 수 없으면(권한·비보안 출처) 조용히 넘어간다: 값은 화면에 그대로 있어 눈으로 읽을 수 있다.
 * 값은 로그·브리지에 싣지 않는다.
 */
export function CopyableValue({ value, label }: { value: string; label: string }) {
  const t = useT()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      // 복사하지 못해도 알리지 않는다(값이 화면에 있다).
    }
  }

  return (
    <span className="inline-flex items-center gap-1">
      <span className="break-all">{value}</span>
      <Button
        variant="ghost"
        size="icon"
        className="-my-2.5 -mr-3 text-muted-foreground"
        aria-label={copied ? t('tx.detail.copied') : t('tx.detail.copy', { label })}
        onClick={() => void copy()}
      >
        <ToolIcon icon={copied ? Checkmark24Filled : Copy24Regular} className="size-5" />
      </Button>
      <span className="sr-only" aria-live="polite">
        {copied ? t('tx.detail.copied') : ''}
      </span>
    </span>
  )
}

/**
 * 상세 첫 로딩: 위 금액 카드(`DetailHero`: 이름 sm → hero 금액 → 상태 sm)와 항목 묶음 모양 그대로.
 * 글자 줄은 `SkeletonText`라 큰 글씨에서도 데이터가 오기 전후 자리가 같다.
 */
export function DetailSkeleton() {
  const t = useT()
  return (
    <div role="status" aria-busy className="flex flex-col gap-6">
      <span className="sr-only">{t('common.loading')}</span>
      <Card aria-hidden className="gap-2">
        <Skeleton className="mb-2 size-12" />
        <SkeletonText size="sm" className="w-1/3" />
        <SkeletonText size="3xl" className="w-1/2 leading-tight" />
        <SkeletonText size="sm" className="w-16" />
      </Card>
      <DetailSectionSkeleton rows={6} />
    </div>
  )
}

type DetailErrorProps = {
  error: ApiError
  query: DetailQuery
  /** 404 안내. 화면마다 대상 이름이 달라(현금영수증·발송 건) 바꿔 넣는다. 기본은 거래. */
  notFound?: { title: string; description?: string }
}

/** 다시 불러와도 같은 "없음" 응답: 404, 서버 거래 상세의 400 `TRANSACTION_NOT_FOUND`. */
const isNotFound = (error: ApiError) => error.status === 404 || error.code === 'TRANSACTION_NOT_FOUND'

/**
 * 상세 조회 실패. 없는 건(기간이 지났거나 없는 id, 볼 수 없는 거래)은 다시 불러와도 같아서 빈 상태 안내만 한다.
 * 그 밖의 실패는 배치를 바꾸지 않는다: 금액 카드 틀에 값만 "-"(스크린리더 "불러오지 못함")이고
 * 카드 맨 아래에 "불러오지 못했어요 [다시 시도]"(`LoadFailedRetry`).
 */
export function DetailError({ error, query, notFound }: DetailErrorProps) {
  const t = useT()
  if (isNotFound(error)) {
    return (
      <Card padding="none">
        <EmptyState
          icon={magnifyingGlassIcon}
          title={notFound?.title ?? t('tx.detail.notFound')}
          description={notFound ? notFound.description : t('tx.detail.notFoundBody')}
        />
      </Card>
    )
  }
  return (
    <Card className="gap-2">
      <p className="text-sm text-muted-foreground">
        <ValueUnavailable />
      </p>
      <Amount unavailable size="hero" />
      <DetailRetry query={query} />
    </Card>
  )
}
