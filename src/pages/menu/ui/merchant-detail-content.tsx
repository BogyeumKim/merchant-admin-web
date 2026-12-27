import type { ReactNode } from 'react'

import {
  FEATURE_KEYS,
  isPaymentTypeCode,
  PAY_TYPE_LABEL_KEY,
  useAccountScopeData,
  useMerchantDetailData,
  type FeatureKey,
  type FeatureStatus,
  type MerchantDetail,
} from '@/entities/merchant'
import { useT, type MessageKey } from '@/shared/i18n'
import { Badge, type BadgeTone } from '@/shared/ui/badge'
import { Card, Section } from '@/shared/ui/card'
import {
  buildingStoreIcon,
  chatIcon,
  clipboardTextEditIcon,
  kakaoTalkIcon,
  documentTextIcon,
  numberSymbolSquareIcon,
  vaultIcon,
} from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import type { BadgeIcon } from '@/shared/ui/icon-badge'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { LoadFailedRetry } from '@/shared/ui/load-failed-retry'
import { Skeleton, SkeletonText } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { MerchantHeading, MerchantHeadingSkeleton } from './merchant-heading'

/** 결제 서비스 그림: 같은 서비스를 여는 메뉴(카탈로그)와 같다. */
const FEATURE_ICON: Record<FeatureKey, BadgeIcon> = {
  smsRequest: chatIcon,
  kakaoRequest: kakaoTalkIcon,
  keyinRequest: numberSymbolSquareIcon,
  cashReceipt: documentTextIcon,
  cancelRequest: clipboardTextEditIcon,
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
 * 사업자등록번호·대표자는 서버가 가린 값이다. 전화·이메일·주소·계좌는 두지 않는다. 서버에 없는 값은 줄을 뺀다.
 */
export function MerchantDetailContent({ mid }: { mid: string }) {
  const t = useT()
  const query = useMerchantDetailData(mid)

  if (query.isPending) return <MerchantDetailSkeleton />
  if (query.isError && query.error.code === 'MERCHANT_NOT_FOUND') {
    return (
      <Card padding="none">
        <EmptyState icon={buildingStoreIcon} title={t('merchantInfo.notFound')} />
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
  const months = merchant.maxInstallmentMonths
  const installment =
    months === undefined
      ? undefined
      : months === 0
        ? t('merchantInfo.maxInstallment.none')
        : t('merchantInfo.maxInstallment.months', { count: months })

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
          extra={[
            [t('merchantInfo.terminalNo'), merchant.terminalNo],
            [t('merchantInfo.businessType'), merchant.businessType],
            [t('merchantInfo.maxInstallment'), installment],
            [t('merchantInfo.businessNumber'), merchant.maskedBusinessNumber],
            [t('merchantInfo.representative'), merchant.maskedRepresentative],
          ]}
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
              icon={vaultIcon}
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

/** 상태·결제 유형과, 서버가 준 값만 있는 나머지 줄(첫 카드 안). */
function SummaryRows({
  status,
  paymentType,
  extra = [],
}: {
  status: ReactNode
  paymentType: ReactNode
  extra?: readonly (readonly [label: string, value: string | undefined])[]
}) {
  const t = useT()
  const rows: readonly (readonly [string, ReactNode])[] = [
    [t('merchantInfo.status'), status],
    [t('merchantInfo.paymentType'), paymentType],
    ...extra.filter(([, value]) => value !== undefined),
  ]
  return (
    <dl className="flex flex-col gap-3 text-base">
      {rows.map(([label, value]) => (
        // 한 줄에 안 들어가면(큰 글씨) 값이 다음 줄 오른쪽으로 내려간다(`DetailList`와 같다).
        <div key={label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="ml-auto min-w-0 text-right font-medium wrap-anywhere tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** 결제 서비스 줄(출시 스위치가 켜진 것만, 없으면 묶음째 숨긴다). 값(배지 또는 "-")만 부르는 쪽이 정한다. */
function ServiceRows({ value }: { value: (feature: FeatureKey) => ReactNode }) {
  const t = useT()
  const launched = useAccountScopeData().data?.launchFeatures
  const features = FEATURE_KEYS.filter((feature) => launched?.[feature])
  if (features.length === 0) return null
  return (
    <Section title={t('merchantInfo.services')} padding="list">
      <RowList>
        {features.map((feature) => (
          <li key={feature}>
            <ListRow icon={FEATURE_ICON[feature]} title={t(`merchantInfo.feature.${feature}`)} value={value(feature)} />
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
