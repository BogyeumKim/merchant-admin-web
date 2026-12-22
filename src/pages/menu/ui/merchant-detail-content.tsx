import type { ReactNode } from 'react'
import {
  CreditCard,
  FileText,
  MessageCircle,
  MessageSquareText,
  CircleArrowLeft,
  Store,
  University,
  type LucideIcon,
} from 'lucide-react'

import {
  FEATURE_KEYS,
  isPaymentTypeCode,
  PAY_TYPE_LABEL_KEY,
  useMerchantDetailData,
  type FeatureKey,
  type FeatureStatus,
  type MerchantDetail,
} from '@/entities/merchant'
import { useT, type MessageKey } from '@/shared/i18n'
import { Badge, type BadgeTone } from '@/shared/ui/badge'
import { Card, Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import type { IconBadgeTone } from '@/shared/ui/icon-badge'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadFailedRetry } from '@/shared/ui/load-failed-retry'
import { Skeleton, SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { MerchantHeading, MerchantHeadingSkeleton } from './merchant-heading'

/** 결제 서비스 아이콘·색: 같은 서비스를 여는 메뉴(카탈로그)와 같다. */
const FEATURE_LOOK: Record<FeatureKey, { icon: LucideIcon; tone: IconBadgeTone }> = {
  smsRequest: { icon: MessageSquareText, tone: 'violet' },
  kakaoRequest: { icon: MessageCircle, tone: 'violet' },
  keyinRequest: { icon: CreditCard, tone: 'violet' },
  cashReceipt: { icon: FileText, tone: 'teal' },
  cancelRequest: { icon: CircleArrowLeft, tone: 'violet' },
}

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
  if (query.isError && query.error.status === 404) {
    return (
      <Card padding="none">
        <EmptyState icon={Store} title={t('merchantInfo.notFound')} />
      </Card>
    )
  }
  if (query.isError) {
    // 못 불러와도 같은 배치: 값 자리만 "-", 첫 카드 맨 아래 "불러오지 못했어요 [다시 시도]"로 다시 부른다.
    return (
      <MerchantDetailUnavailable
        retry={<LoadFailedRetry className="pt-2" retrying={query.isFetching} onRetry={() => void query.refetch()} />}
      />
    )
  }
  return <MerchantDetailView merchant={query.data} />
}

function MerchantDetailView({ merchant }: { merchant: MerchantDetail }) {
  const t = useT()
  const suspended = merchant.status === 'suspended'
  const paymentType = isPaymentTypeCode(merchant.paymentType)
    ? t(PAY_TYPE_LABEL_KEY[merchant.paymentType])
    : t('merchantInfo.paymentType.unknown')

  return (
    <>
      <Card>
        <MerchantHeading merchantId={merchant.merchantId} merchantName={merchant.merchantName} />
        <SummaryRows
          status={
            // 배지는 예외(정지)에만. 정상은 글자로만 쓴다.
            suspended ? (
              <Badge tone="warning">{t('merchantInfo.status.suspended')}</Badge>
            ) : (
              t('merchantInfo.status.active')
            )
          }
          paymentType={paymentType}
        />
      </Card>

      <ServiceRows
        value={(feature) => {
          const badge = FEATURE_BADGE[merchant.features[feature]]
          return <Badge tone={badge.tone}>{t(badge.key)}</Badge>
        }}
      />

      {/* 정산 계좌·수수료는 전체메뉴에도 따로 있는 화면이라 여기서는 그 화면으로 잇기만 한다(같은 내용을 두 곳에 그리지 않게). */}
      <Section title={t('merchantInfo.settlement')} padding="list">
        <RowList>
          <li>
            <ListRow
              icon={University}
              iconTone="indigo"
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

/** 상태·결제 유형 두 줄(첫 카드 안). */
function SummaryRows({ status, paymentType }: { status: ReactNode; paymentType: ReactNode }) {
  const t = useT()
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 text-base">
      <dt className="text-muted-foreground">{t('merchantInfo.status')}</dt>
      <dd className="flex justify-end text-right font-medium">{status}</dd>
      <dt className="text-muted-foreground">{t('merchantInfo.paymentType')}</dt>
      <dd className="text-right font-medium">{paymentType}</dd>
    </dl>
  )
}

/** 결제 서비스 5종 줄. 값(배지 또는 "-")만 부르는 쪽이 정한다. */
function ServiceRows({ value }: { value: (feature: FeatureKey) => ReactNode }) {
  const t = useT()
  return (
    <Section title={t('merchantInfo.services')} padding="list">
      <RowList>
        {FEATURE_KEYS.map((feature) => (
          <li key={feature}>
            <ListRow
              icon={FEATURE_LOOK[feature].icon}
              iconTone={FEATURE_LOOK[feature].tone}
              title={t(`merchantInfo.feature.${feature}`)}
              value={value(feature)}
            />
          </li>
        ))}
      </RowList>
    </Section>
  )
}

/** 못 불러왔을 때: 위와 같은 배치에 이름만 두고 값은 "-". 상호 자리도 "-"(어느 가맹점인지 모르므로 정산 계좌 잇기는 뺀다). */
function MerchantDetailUnavailable({ retry }: { retry: ReactNode }) {
  return (
    <>
      <Card>
        <h2 className="text-2xl font-bold">
          <ValueUnavailable />
        </h2>
        <SummaryRows status={<ValueUnavailable />} paymentType={<ValueUnavailable />} />
        {retry}
      </Card>
      <ServiceRows value={() => <ValueUnavailable />} />
    </>
  )
}

/**
 * 첫 로딩: 못 불러왔을 때(`MerchantDetailUnavailable`)처럼 같은 부품에 이름은 그대로 두고 값 자리만 자리표시로 채운다.
 * 상호·MID·값은 `SkeletonText`, 서비스 배지는 `Badge`와 같은 높이(xs 줄 + 위아래 2)의 둥근 막대라 큰 글씨에서도 자리가 같다.
 */
export function MerchantDetailSkeleton() {
  const t = useT()
  return (
    <div role="status" aria-busy className="flex flex-col gap-6">
      <span className="sr-only">{t('common.loading')}</span>
      <Card aria-hidden>
        <MerchantHeadingSkeleton />
        <SummaryRows
          status={<SkeletonText className="w-12" />}
          paymentType={<SkeletonText className="ml-auto w-20" />}
        />
      </Card>
      <div aria-hidden>
        <ServiceRows value={() => <Skeleton className="box-content h-text-line w-14 rounded-full py-0.5 text-xs" />} />
      </div>
    </div>
  )
}
