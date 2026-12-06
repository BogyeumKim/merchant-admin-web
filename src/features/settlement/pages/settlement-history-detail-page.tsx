import { Landmark } from 'lucide-react'

import { useSettlementDetailData, type SettlementDetail } from '@/entities/settlement'
import { Message, useT } from '@/shared/i18n'
import { formatDayHeading } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card, CardTitle, Section } from '@/shared/ui/card'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { accountText, formatDateRange } from '../lib/settlement-format'
import { DetailDivider, DetailHero, DetailHeroSkeleton, DetailRow, DetailRows } from '../ui/detail-rows'
import { SettlementStatusBadge } from '../ui/status-badges'

/**
 * `/settlement/history/:itemId`: 입금 한 건. [입금액 큰 금액 + 상태 → 이름–값 줄] → 계산식(매출 → 취소 → 수수료 → 조정 = 입금액)
 * → 매출 구성(결제수단·카드사) → 입금 계좌.
 */
export function SettlementHistoryDetailPage({ id }: { id: string }) {
  const t = useT()
  const { data, error, isPending, refetch } = useSettlementDetailData(id)

  return (
    <Page>
      <PageHeader title={t('settle.detail.title')} backTo="/settlement/history" />
      <PageContent>
        {isPending ? (
          <DetailHeroSkeleton rows={4} />
        ) : error ? (
          <Card padding="none">
            <ErrorState error={error} onRetry={() => void refetch()} />
          </Card>
        ) : (
          <DetailBody detail={data} />
        )}
      </PageContent>
    </Page>
  )
}

function DetailBody({ detail }: { detail: SettlementDetail }) {
  const t = useT()
  const locale = useLocale()
  const account = accountText(detail.account, t)
  const feeTotal = detail.fee + detail.feeVat

  return (
    <>
      {detail.status === 'held' && detail.holdReason && (
        <Notice tone="warning" title={t('settle.hold.bannerTitle')}>
          <p>{t('settle.hold.reason', { reason: t(`settle.hold.${detail.holdReason}`) })}</p>
          <p>{t('settle.detail.heldBody')}</p>
        </Notice>
      )}

      <DetailHero
        label={t('settle.detail.amount')}
        amount={detail.amount}
        status={<SettlementStatusBadge status={detail.status} depositDate={detail.depositDate} />}
      >
        <DetailRow label={t('settle.detail.merchant')} value={detail.merchantName} />
        <DetailRow label={t('settle.detail.depositDate')} value={formatDayHeading(detail.depositDate, locale)} />
        <DetailRow
          label={t('settle.detail.salesPeriod')}
          value={formatDateRange(detail.salesFrom, detail.salesTo, locale)}
        />
        <DetailRow
          label={t('settle.detail.transactions')}
          value={t('settle.count', { count: detail.transactionCount })}
        />
      </DetailHero>

      {/* 계산식 카드: 어디서 얼마가 빠졌는지 한눈에(배민 "매출 - 비용 = 실제 입금액"). 빼는 값은 음수로 보인다. */}
      <Card>
        <CardTitle>{t('settle.detail.calc')}</CardTitle>
        <DetailRows>
          <DetailRow label={t('settle.detail.grossSales')} value={<Amount value={detail.grossSales} />} />
          <DetailRow label={t('settle.detail.cancel')} value={<Amount value={-detail.cancelAmount || 0} />} />
          <DetailRow
            label={t('settle.detail.fee')}
            hint={
              <Message
                k="settle.detail.feeBreakdown"
                vars={{ fee: <Amount value={detail.fee} />, vat: <Amount value={detail.feeVat} /> }}
              />
            }
            value={<Amount value={-feeTotal} />}
          />
          <DetailRow label={t('settle.detail.adjustment')} value={<Amount value={detail.adjustment} signed />} />
          <DetailDivider />
          <DetailRow strong label={t('settle.detail.amount')} value={<Amount value={detail.amount} />} />
        </DetailRows>
      </Card>

      <Section title={t('settle.detail.byMethod')} padding="list">
        <RowList inset="none">
          {detail.byMethod.map((row) => (
            <li key={row.method}>
              <ListRow
                title={t(`settle.method.${row.method}`)}
                description={t('settle.count', { count: row.count })}
                value={<Amount value={row.amount} />}
              />
            </li>
          ))}
        </RowList>
      </Section>

      <Section title={t('settle.detail.byIssuer')} padding="list">
        <RowList inset="none">
          {detail.byCardIssuer.map((row) => (
            <li key={row.issuer}>
              <ListRow
                title={row.issuer}
                description={t('settle.count', { count: row.count })}
                value={<Amount value={row.amount} />}
              />
            </li>
          ))}
        </RowList>
      </Section>

      <Section title={t('settle.detail.account')} padding="list">
        <ListRow
          icon={Landmark}
          title={
            <>
              <span aria-hidden>{account.text}</span>
              <span className="sr-only">{account.label}</span>
            </>
          }
        />
      </Section>

      <Notice>{t('settle.bankNotice')}</Notice>
    </>
  )
}
