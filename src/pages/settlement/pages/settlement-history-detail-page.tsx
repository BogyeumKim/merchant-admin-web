import type { ReactNode } from 'react'

import { useSettlementDetailData, useSettlementTransactionsData, type SettlementDetail } from '@/entities/settlement'
import { cardIssuerText, cardTitle, productText } from '@/entities/transaction'
import { Message, useT } from '@/shared/i18n'
import { formatDateTimeLabel, formatDayHeading, formatMonthDayRange } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Card, CardTitle, Section } from '@/shared/ui/card'
import { SHARE_TONES, ShareChart } from '@/shared/ui/chart/share-chart'
import { vaultIcon } from '@/shared/ui/color-icons'
import { ListRow, RowList, RowName } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { LoadMoreFooter } from '@/shared/ui/load-more-footer'
import { SkeletonText } from '@/shared/ui/skeleton'
import { LoadFailedRetry } from '@/shared/ui/load-failed-retry'
import { Timeline } from '@/shared/ui/timeline'

import { accountText } from '../lib/settlement-format'
import {
  DetailDivider,
  DetailHero,
  DetailHeroSkeleton,
  DetailHeroUnavailable,
  DetailNotFound,
  DetailRow,
  DetailRows,
} from '../ui/detail-rows'
import { SETTLEMENT_ICON } from '../lib/status-icon'
import { SettlementStatusBadge } from '../ui/status-badges'

/**
 * `/settlement/history/:itemId`: 입금 한 건. [입금액 큰 금액 + 상태 → 이름–값 줄] → 계산식(매출 → 취소 → 수수료 → 선지급 = 입금액)
 * → 매출 구성(결제수단·카드사) → 입금 계좌 → 거래별 내역.
 */
export function SettlementHistoryDetailPage({ id }: { id: string }) {
  const t = useT()
  const query = useSettlementDetailData(id)
  // 상세라 "HH:mm 기준 ↻"는 두지 않는다. 실패하면 같은 배치(값은 "-")에 첫 카드 맨 아래 [다시 시도]만 나타난다.
  const retry = query.isError && (
    <LoadFailedRetry error={query.error} retrying={query.isFetching} onRetry={() => void query.refetch()} />
  )

  return (
    <Page>
      <PageHeader title={t('settle.detail.title')} backTo="/settlement/history" />
      <PageContent>
        {query.data ? (
          <DetailBody detail={query.data} retry={retry} />
        ) : query.isError && query.error.code === 'SETTLEMENT_NOT_FOUND' ? (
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
  const account = detail.account && accountText(detail.account, t)
  const prepaid = detail.prepaidAmount + detail.prepaidFee
  const feeTotal = detail.fee + detail.feeVat
  // 취소를 뺀 금액이라 취소만 있는 날은 0 이하다: 비율을 그릴 수 없어 뺀다.
  // 색은 결제수단 순서로 정한 뒤 뺀다(건이 바뀌어도 같은 수단은 같은 색).
  const methods = detail.byMethod
    .map((row, index) => ({
      key: row.method,
      label: t(`settle.method.${row.method}`),
      value: row.amount,
      tone: SHARE_TONES[index] ?? ('other' as const),
      description: t('settle.count', { count: row.count }),
    }))
    .filter((row) => row.value > 0)

  return (
    <>
      <DetailHero
        retry={retry}
        label={t('settle.detail.amount')}
        icon={SETTLEMENT_ICON[detail.status]}
        amount={detail.amount}
        status={<SettlementStatusBadge status={detail.status} depositDate={detail.depositDate} />}
      >
        <DetailRow label={t('settle.detail.merchant')} value={detail.merchantName ?? detail.merchantId} />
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
              description: formatMonthDayRange(detail.salesFrom, detail.salesTo, locale),
              state: 'done',
            },
            {
              key: 'deposit',
              title: t(`settle.cal.${detail.status}`),
              description: formatDayHeading(detail.depositDate, locale),
              state: detail.status === 'settled' ? 'done' : 'upcoming',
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
            value={<Amount value={-feeTotal || 0} />}
          />
          {prepaid !== 0 && (
            <DetailRow
              label={t('settle.detail.prepaid')}
              hint={
                <Message
                  k="settle.detail.prepaidBreakdown"
                  vars={{ amount: <Amount value={detail.prepaidAmount} />, fee: <Amount value={detail.prepaidFee} /> }}
                />
              }
              value={<Amount value={-prepaid} />}
            />
          )}
          {detail.otherDeduction !== 0 && (
            <DetailRow label={t('settle.detail.other')} value={<Amount value={-detail.otherDeduction} />} />
          )}
          <DetailDivider />
          <DetailRow strong label={t('settle.detail.amount')} value={<Amount value={detail.amount} />} />
        </DetailRows>
      </Card>

      {methods.length > 0 && (
        <Section title={t('settle.detail.byMethod')}>
          <ShareChart data={methods} renderValue={(value) => <Amount value={value} />} />
        </Section>
      )}

      {detail.byCardIssuer.length > 0 && (
        <Section title={t('settle.detail.byIssuer')} padding="list">
          <RowList inset="none">
            {detail.byCardIssuer
              .filter((row) => row.count > 0)
              .map((row) => (
                <li key={row.issuer}>
                  <ListRow
                    title={cardIssuerText(t, { cardIssuer: row.cardIssuer, cardIssuerName: row.issuer })}
                    description={t('settle.count', { count: row.count })}
                    value={<Amount value={row.amount} />}
                  />
                </li>
              ))}
          </RowList>
        </Section>
      )}

      {account && (
        <Section title={t('settle.detail.account')} padding="list">
          <ListRow
            icon={vaultIcon}
            title={
              <>
                <span aria-hidden>{account.text}</span>
                <span className="sr-only">{account.label}</span>
              </>
            }
          />
        </Section>
      )}

      <Notice>{t('settle.bankNotice')}</Notice>

      <TransactionsSection id={detail.id} />
    </>
  )
}

/** 이 입금에 든 거래. 끝없이 이어 부르므로 맨 아래에 둔다. 거래 상세는 다른 탭 화면이라 잇지 않는다. */
function TransactionsSection({ id }: { id: string }) {
  const t = useT()
  const locale = useLocale()
  const query = useSettlementTransactionsData(id)
  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  if (query.data && items.length === 0 && !query.hasNextPage) return null

  return (
    <div className="flex flex-col gap-2">
      <Section title={t('settle.detail.transactionList')} padding="list">
        {query.data ? (
          <RowList inset="none">
            {items.map((item) => {
              const card = cardTitle(t, item)
              const product = productText(t, item)
              // 같은 거래의 결제와 취소가 한 정산에 함께 들 수 있다.
              return (
                <li key={`${item.transactionId}-${item.type}-${item.transactedAt}`}>
                  <ListRow
                    // 거래내역 줄과 같은 모양. 취소는 보조 줄 맨 앞 글자와 금액의 "−"로 알린다.
                    title={<RowName>{card ?? product ?? t(`tx.event.${item.type}`)}</RowName>}
                    description={
                      <MetaLine
                        items={[
                          item.type === 'cancel' && t('tx.event.cancel'),
                          formatDateTimeLabel(item.transactedAt, locale),
                          card !== undefined && product && <RowName key="product">{product}</RowName>,
                        ]}
                      />
                    }
                    value={<Amount value={item.amount} />}
                    valueDescription={
                      <span>
                        <Message k="settle.detail.depositOf" vars={{ amount: <Amount value={item.depositAmount} /> }} />
                      </span>
                    }
                  />
                </li>
              )
            })}
          </RowList>
        ) : query.isError ? (
          <LoadFailedRetry
            className="px-6 py-4"
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <div role="status" className="flex flex-col gap-4 px-6 py-4">
            <span className="sr-only">{t('common.loading')}</span>
            <SkeletonText className="w-full" />
            <SkeletonText className="w-full" />
          </div>
        )}
      </Section>
      {query.data && (
        <LoadMoreFooter
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          isFetchNextPageError={query.isFetchNextPageError}
          onLoadMore={() => void query.fetchNextPage()}
          pageCount={query.data.pages.length}
        />
      )}
    </div>
  )
}
