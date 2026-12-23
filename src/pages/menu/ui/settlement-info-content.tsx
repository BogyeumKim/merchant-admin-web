import type { ReactNode } from 'react'

import { useMerchantDetailData, useSettlementInfoData, type FeeType, type SettlementInfo } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { bankName } from '@/shared/lib/bank'
import { formatFeeRate } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Card, Section } from '@/shared/ui/card'
import { buildingStoreIcon } from '@/shared/ui/color-icons'
import { DetailList, DetailSectionSkeleton } from '@/shared/ui/detail-list'
import { EmptyState } from '@/shared/ui/empty-state'
import { Notice } from '@/shared/ui/notice'
import { LoadFailedRetry } from '@/shared/ui/load-failed-retry'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { MerchantHeading, MerchantHeadingSkeleton } from './merchant-heading'

const FEE_LABEL = {
  general: 'settlementInfo.fee.general',
  small: 'settlementInfo.fee.small',
  medium1: 'settlementInfo.fee.medium1',
  medium2: 'settlementInfo.fee.medium2',
  medium3: 'settlementInfo.fee.medium3',
  overseas: 'settlementInfo.fee.overseas',
} as const satisfies Record<FeeType, string>

/**
 * 정산 계좌·주기·수수료율(보기 전용). 바꾸는 동작은 두지 않는다: 계좌·수수료는 계약 사항이라 고객센터를 거친다
 * (토스페이먼츠·KG이니시스 가맹점 관리자도 조회만 열고 변경은 서류 접수로 받는다).
 * 순서는 사장님이 가장 자주 확인하는 것부터: 돈이 들어오는 곳(계좌) → 언제(주기) → 얼마나 떼는지(수수료).
 */
export function SettlementInfoContent({ mid }: { mid: string }) {
  const t = useT()
  const query = useSettlementInfoData(mid)

  if (query.isPending) return <SettlementInfoSkeleton />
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
      <SettlementInfoUnavailable
        mid={mid}
        retry={
          <LoadFailedRetry
            className="pt-2"
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        }
      />
    )
  }
  return <SettlementInfoView info={query.data} />
}

/**
 * 못 불러왔을 때: 머리 카드·계좌·수수료 묶음을 그대로 두고 값만 "-".
 * 상호·MID는 다른 API(가맹점 검색)로 따로 받아 보인다.
 */
function SettlementInfoUnavailable({ mid, retry }: { mid: string; retry: ReactNode }) {
  const t = useT()
  const { data: merchant } = useMerchantDetailData(mid)
  const unavailable = <ValueUnavailable />
  return (
    <>
      <Card>
        {merchant ? (
          <MerchantHeading merchantId={merchant.merchantId} merchantName={merchant.merchantName} />
        ) : (
          <h2 className="text-2xl font-bold">{unavailable}</h2>
        )}
        {retry}
      </Card>
      <Section title={t('settlementInfo.account')} padding="list">
        <DetailList
          items={[
            { label: t('settlementInfo.bank'), value: unavailable },
            { label: t('settlementInfo.accountNumber'), value: unavailable },
            { label: t('settlementInfo.cycle'), value: unavailable },
          ]}
        />
      </Section>
      <Section title={t('settlementInfo.fees')} padding="list">
        <DetailList
          items={[
            { label: t('settlementInfo.fee.general'), value: unavailable },
            { label: t('settlementInfo.fee.overseas'), value: unavailable },
          ]}
        />
      </Section>
    </>
  )
}

function SettlementInfoView({ info }: { info: SettlementInfo }) {
  const t = useT()
  const locale = useLocale()

  return (
    <>
      {/* 어느 가맹점의 계좌·수수료인지 먼저 보인다(가맹점 정보 상세와 같은 머리). */}
      <Card>
        <MerchantHeading merchantId={info.merchantId} merchantName={info.merchantName} />
      </Card>

      <Section title={t('settlementInfo.account')} padding="list">
        <DetailList
          items={[
            ...(info.account
              ? [
                  { label: t('settlementInfo.bank'), value: bankName(info.account.bankCode, t) },
                  { label: t('settlementInfo.accountNumber'), value: info.account.last4 },
                ]
              : []),
            ...(info.cycleDays === undefined
              ? []
              : [
                  {
                    label: t('settlementInfo.cycle'),
                    value: t('settlementInfo.cycleValue', { days: info.cycleDays }),
                    hint: info.cycleDays > 0 && t('settlementInfo.cycleHint', { count: info.cycleDays }),
                  },
                ]),
          ]}
        />
        {!info.account && <p className="px-6 py-3 text-sm text-muted-foreground">{t('settlementInfo.noAccount')}</p>}
      </Section>

      <Section title={t('settlementInfo.fees')} padding="list">
        <DetailList
          items={info.fees.map((fee) => ({
            label: t(FEE_LABEL[fee.type]),
            value: formatFeeRate(fee.ratePercent, locale),
          }))}
        />
        {/* 어느 등급이 적용 중인지는 서버도 모른다: 등급이 여럿이면 그 사실과 물어볼 곳을 알린다. */}
        {info.fees.length === 0 ? (
          <p className="px-6 py-3 text-sm text-muted-foreground">{t('settlementInfo.noFees')}</p>
        ) : (
          info.fees.some((fee) => fee.type !== 'general' && fee.type !== 'overseas') && (
            <p className="px-6 py-3 text-sm text-muted-foreground">{t('settlementInfo.feeTierHint')}</p>
          )
        )}
      </Section>

      <Notice title={t('settlementInfo.change.title')}>{t('settlementInfo.change.body')}</Notice>
    </>
  )
}

/** 첫 로딩: 머리 카드(상호·MID) · 계좌·수수료 묶음 모양 그대로. 글자 줄은 `SkeletonText`. */
export function SettlementInfoSkeleton() {
  const t = useT()
  return (
    <div role="status" aria-busy className="flex flex-col gap-6">
      <span className="sr-only">{t('common.loading')}</span>
      <Card>
        <MerchantHeadingSkeleton />
      </Card>
      <DetailSectionSkeleton rows={3} />
      <DetailSectionSkeleton rows={2} />
    </div>
  )
}
