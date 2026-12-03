import { Store } from 'lucide-react'

import {
  FEATURE_KEYS,
  isPaymentTypeCode,
  PAYMENT_TYPE_LABEL_KEY,
  useMerchantDetailData,
  type FeatureStatus,
  type MerchantDetail,
} from '@/entities/merchant'
import { useT, type MessageKey } from '@/shared/i18n'
import { Badge, type BadgeTone } from '@/shared/ui/badge'
import { Card, Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Skeleton } from '@/shared/ui/skeleton'

/** 결제 서비스 상태 배지. 막힌 상태의 이름은 메뉴 배지와 같은 문구(`unavailable.*.badge`)를 쓴다. */
const FEATURE_BADGE: Record<FeatureStatus, { key: MessageKey; tone: BadgeTone }> = {
  available: { key: 'merchantInfo.featureStatus.available', tone: 'success' },
  unavailable: { key: 'unavailable.unavailable.badge', tone: 'neutral' },
  suspended: { key: 'unavailable.suspended.badge', tone: 'warning' },
  notApplicable: { key: 'unavailable.notApplicable.badge', tone: 'neutral' },
}

/**
 * 가맹점 상세 본문(헤더 아래). 바로 상세(1곳)와 목록 → 상세(여러 곳)가 같이 쓴다.
 * 상호·MID·상태·결제 유형·결제 서비스 5종만 보여 준다. 사업자번호·연락처·계좌 원문은 두지 않는다.
 */
export function MerchantDetailContent({ mid }: { mid: string }) {
  const t = useT()
  const query = useMerchantDetailData(mid)

  if (query.isPending) return <MerchantDetailSkeleton />
  if (query.isError) {
    return (
      <Card padding="none">
        {query.error.status === 404 ? (
          <EmptyState icon={Store} title={t('merchantInfo.notFound')} />
        ) : (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        )}
      </Card>
    )
  }
  return <MerchantDetailView merchant={query.data} />
}

function MerchantDetailView({ merchant }: { merchant: MerchantDetail }) {
  const t = useT()
  const suspended = merchant.status === 'suspended'
  const paymentType = isPaymentTypeCode(merchant.paymentType)
    ? t(PAYMENT_TYPE_LABEL_KEY[merchant.paymentType])
    : t('merchantInfo.paymentType.unknown')

  return (
    <>
      <Card>
        <div className="flex flex-col gap-1">
          {/* 상호는 말줄임하지 않는다(긴 상호는 줄바꿈). 상호가 없으면 MID를 제목으로. */}
          <h2 className="text-2xl font-bold break-words">{merchant.merchantName ?? merchant.merchantId}</h2>
          <p className="text-sm text-muted-foreground tabular-nums">{merchant.merchantId}</p>
        </div>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 text-base">
          <dt className="text-muted-foreground">{t('merchantInfo.status')}</dt>
          <dd className="flex justify-end text-right font-medium">
            {/* 배지는 예외(정지)에만. 정상은 글자로만 쓴다. */}
            {suspended ? (
              <Badge tone="warning">{t('merchantInfo.status.suspended')}</Badge>
            ) : (
              t('merchantInfo.status.active')
            )}
          </dd>
          <dt className="text-muted-foreground">{t('merchantInfo.paymentType')}</dt>
          <dd className="text-right font-medium">{paymentType}</dd>
        </dl>
      </Card>

      <Section title={t('merchantInfo.services')} padding="list">
        <RowList inset="none">
          {FEATURE_KEYS.map((feature) => {
            const badge = FEATURE_BADGE[merchant.features[feature]]
            return (
              <li key={feature}>
                <ListRow
                  title={t(`merchantInfo.feature.${feature}`)}
                  value={<Badge tone={badge.tone}>{t(badge.key)}</Badge>}
                />
              </li>
            )
          })}
        </RowList>
      </Section>

      {/* 정산 계좌·수수료는 전체메뉴에도 따로 있는 화면이라 여기서는 그 화면으로 잇기만 한다(같은 내용을 두 곳에 그리지 않게). */}
      <Section title={t('merchantInfo.settlement')} padding="list">
        <RowList inset="none">
          <li>
            <ListRow
              to={`/menu/settlement-account/${encodeURIComponent(merchant.merchantId)}`}
              title={t('menu.settlementAccount')}
              description={t('merchantInfo.settlementHint')}
            />
          </li>
        </RowList>
      </Section>
    </>
  )
}

export function MerchantDetailSkeleton() {
  const t = useT()
  return (
    <div role="status" aria-busy className="flex flex-col gap-6">
      <span className="sr-only">{t('common.loading')}</span>
      <Card>
        <Skeleton className="h-7 w-3/5" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="mt-2 h-4 w-full" />
        <Skeleton className="h-4 w-full" />
      </Card>
      <Card padding="list">
        {FEATURE_KEYS.map((feature) => (
          <div key={feature} className="flex min-h-18 items-center gap-4 px-6 py-4">
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
        ))}
      </Card>
    </div>
  )
}
