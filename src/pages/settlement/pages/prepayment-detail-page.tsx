import type { ReactNode } from 'react'
import { University } from 'lucide-react'

import { usePrepaymentDetailData, type PrepaymentDetail } from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { formatDayHeading } from '@/shared/lib/format'
import { useHideAmounts, useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Section } from '@/shared/ui/card'
import { ListRow } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { LoadFailedRetry } from '@/shared/ui/load-failed-retry'
import { Timeline } from '@/shared/ui/timeline'

import { accountText, formatMonthDayUnbroken } from '../lib/settlement-format'
import {
  DetailDivider,
  DetailHero,
  DetailHeroSkeleton,
  DetailHeroUnavailable,
  DetailNotFound,
  DetailRow,
} from '../ui/detail-rows'
import { PREPAYMENT_LOOK } from '../lib/status-look'
import { PrepaymentStatusBadge } from '../ui/status-badges'

/** `/settlement/prepayments/:itemId`: 선지급 한 건. 금액·이용료·상환 진행과 정산금 차감 일정. */
export function PrepaymentDetailPage({ id }: { id: string }) {
  const t = useT()
  const query = usePrepaymentDetailData(id)
  // 상세라 "HH:mm 기준 ↻"는 두지 않는다. 실패하면 같은 배치(값은 "-")에 첫 카드 맨 아래 [다시 시도]만 나타난다.
  const retry = query.isError && (
    <LoadFailedRetry error={query.error} retrying={query.isFetching} onRetry={() => void query.refetch()} />
  )

  return (
    <Page>
      <PageHeader title={t('settle.pre.detail.title')} backTo="/settlement/prepayments" />
      <PageContent>
        {query.data ? (
          <DetailBody detail={query.data} retry={retry} />
        ) : query.isError && query.error.status === 404 ? (
          <DetailNotFound />
        ) : query.isError ? (
          <DetailHeroUnavailable
            label={t('settle.pre.detail.amount')}
            rows={[
              t('settle.pre.detail.requestedDate'),
              t('settle.pre.detail.fee'),
              t('settle.pre.detail.repayTotal'),
              t('settle.pre.detail.repaid'),
              t('settle.pre.detail.remaining'),
            ]}
            retry={retry}
          />
        ) : (
          <DetailHeroSkeleton rows={6} />
        )}
      </PageContent>
    </Page>
  )
}

function DetailBody({ detail, retry }: { detail: PrepaymentDetail; retry: ReactNode }) {
  const t = useT()
  const locale = useLocale()
  const hideAmounts = useHideAmounts()
  const account = accountText(detail.account, t)
  const remaining = detail.repayTotal - detail.repaidAmount
  const percent = detail.repayTotal > 0 ? Math.round((detail.repaidAmount / detail.repayTotal) * 100) : 0

  return (
    <>
      <DetailHero
        retry={retry}
        label={t('settle.pre.detail.amount')}
        look={PREPAYMENT_LOOK[detail.status]}
        amount={detail.amount}
        status={
          <div className="flex flex-col gap-3">
            <PrepaymentStatusBadge status={detail.status} />
            {detail.status !== 'requested' && !hideAmounts && (
              // 상환 진행 막대(금액 숨김이면 비율이 드러나므로 뺀다). 아래 "상환한 금액"·"남은 금액" 글자가 같은 정보를 알려 주므로 막대는 보조다.
              <div
                role="progressbar"
                aria-label={t('settle.pre.detail.repaid')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div className="h-full rounded-full bg-chart-3" style={{ width: `${percent}%` }} />
              </div>
            )}
          </div>
        }
      >
        <DetailRow
          label={t('settle.pre.detail.requestedDate')}
          value={formatDayHeading(detail.requestedDate, locale)}
        />
        {detail.paidDate && (
          <DetailRow label={t('settle.pre.detail.paidDate')} value={formatDayHeading(detail.paidDate, locale)} />
        )}
        <DetailRow label={t('settle.pre.detail.fee')} value={<Amount value={detail.fee} />} />
        <DetailRow label={t('settle.pre.detail.repayTotal')} value={<Amount value={detail.repayTotal} />} />
        <DetailRow label={t('settle.pre.detail.repaid')} value={<Amount value={detail.repaidAmount} />} />
        <DetailDivider />
        <DetailRow strong label={t('settle.pre.detail.remaining')} value={<Amount value={remaining} />} />
      </DetailHero>

      <Section title={t('settle.pre.detail.schedule')}>
        {detail.repayments.length > 0 ? (
          <Timeline
            items={detail.repayments.map((entry) => ({
              key: entry.date,
              title: formatDayHeading(entry.date, locale),
              description: t(entry.done ? 'settle.pre.detail.done' : 'settle.pre.detail.upcoming'),
              value: <Amount value={-entry.amount} />,
              state: entry.done ? 'done' : 'upcoming',
            }))}
          />
        ) : (
          // 비어 있는 게 아니라 아직 정해지지 않은 것이라 빈 상태(굵은 한 줄) 대신 회색 안내 한 줄로 둔다.
          <p className="text-base text-muted-foreground">{t('settle.pre.detail.noSchedule')}</p>
        )}
      </Section>

      {detail.paidDate && (
        <Section title={t('settle.pre.detail.account')} padding="list">
          <ListRow
            icon={University}
            iconTone="indigo"
            title={
              <>
                <span aria-hidden>{account.text}</span>
                <span className="sr-only">{account.label}</span>
              </>
            }
            description={t('settle.pre.paidOn', { date: formatMonthDayUnbroken(detail.paidDate, locale) })}
          />
        </Section>
      )}

      <Notice>{t('settle.pre.detail.notice')}</Notice>
    </>
  )
}
