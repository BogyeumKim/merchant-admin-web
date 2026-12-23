import type { ReactNode } from 'react'
import { University } from 'lucide-react'
import { useParams } from 'react-router'

import { useSettlementDetailData, type SettlementDetail } from '@/entities/settlement'
import { Message, useT } from '@/shared/i18n'
import { formatDayHeading } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card, CardTitle, Section } from '@/shared/ui/card'
import { SHARE_TONES, ShareChart } from '@/shared/ui/chart/share-chart'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { LoadFailedRetry } from '@/shared/ui/load-failed-retry'
import { Timeline } from '@/shared/ui/timeline'

import { accountText, formatDateRange } from '../lib/settlement-format'
import {
  DetailDivider,
  DetailHero,
  DetailHeroSkeleton,
  DetailHeroUnavailable,
  DetailNotFound,
  DetailRow,
  DetailRows,
} from '../ui/detail-rows'
import { SETTLEMENT_LOOK } from '../lib/status-look'
import { SettlementStatusBadge } from '../ui/status-badges'

/**
 * `/settlement/history/:itemId`: 입금 한 건. [입금액 큰 금액 + 상태 → 이름–값 줄] → 계산식(매출 → 취소 → 수수료 → 조정 = 입금액)
 * → 매출 구성(결제수단·카드사) → 입금 계좌.
 * 정산 내역과 미입금·지급보류 내역(`/settlement/payout-holds/:itemId`)이 같이 쓴다. 기록 없이 열었을 때의 [뒤로]는 연 목록으로.
 */
export function SettlementHistoryDetailPage({ id }: { id: string }) {
  const t = useT()
  const { menuId = 'history' } = useParams()
  const query = useSettlementDetailData(id)
  // 상세라 "HH:mm 기준 ↻"는 두지 않는다. 실패하면 같은 배치(값은 "-")에 첫 카드 맨 아래 [다시 시도]만 나타난다.
  const retry = query.isError && (
    <LoadFailedRetry error={query.error} retrying={query.isFetching} onRetry={() => void query.refetch()} />
  )

  return (
    <Page>
      <PageHeader title={t('settle.detail.title')} backTo={`/settlement/${menuId}`} />
      <PageContent>
        {query.data ? (
          <DetailBody detail={query.data} retry={retry} />
        ) : query.isError && query.error.status === 404 ? (
          <DetailNotFound />
        ) : query.isError ? (
          <DetailHeroUnavailable
            label={t('settle.detail.amount')}
            rows={[t('settle.detail.merchant'), t('settle.detail.transactions')]}
            retry={retry}
          />
        ) : (
          <DetailHeroSkeleton rows={2} />
        )}
      </PageContent>
    </Page>
  )
}

function DetailBody({ detail, retry }: { detail: SettlementDetail; retry: ReactNode }) {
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
        retry={retry}
        label={t('settle.detail.amount')}
        look={SETTLEMENT_LOOK[detail.status]}
        amount={detail.amount}
        status={<SettlementStatusBadge status={detail.status} depositDate={detail.depositDate} />}
      >
        <DetailRow label={t('settle.detail.merchant')} value={detail.merchantName} />
        <DetailRow
          label={t('settle.detail.transactions')}
          value={t('settle.count', { count: detail.transactionCount })}
        />
      </DetailHero>

      <Section title={t('settle.detail.progress')}>
        <Timeline
          items={[
            {
              key: 'sales',
              title: t('settle.detail.salesDone'),
              description: formatDateRange(detail.salesFrom, detail.salesTo, locale),
              state: 'done',
            },
            {
              key: 'deposit',
              title: t(`settle.cal.${detail.status}`),
              description: formatDayHeading(detail.depositDate, locale),
              state: detail.status === 'paid' ? 'done' : detail.status === 'held' ? 'attention' : 'upcoming',
            },
          ]}
        />
      </Section>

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

      <Section title={t('settle.detail.byMethod')}>
        <ShareChart
          // 색은 결제수단 순서로 정한 뒤 없는 수단을 뺀다(건이 바뀌어도 같은 수단은 같은 색).
          data={detail.byMethod
            .map((row, index) => ({
              key: row.method,
              label: t(`settle.method.${row.method}`),
              value: row.amount,
              tone: SHARE_TONES[index] ?? ('other' as const),
              description: t('settle.count', { count: row.count }),
            }))
            .filter((row) => row.value > 0)}
          renderValue={(value) => <Amount value={value} />}
        />
      </Section>

      <Section title={t('settle.detail.byIssuer')} padding="list">
        <RowList inset="none">
          {detail.byCardIssuer
            .filter((row) => row.count > 0)
            .map((row) => (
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
          icon={University}
          iconTone="indigo"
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
