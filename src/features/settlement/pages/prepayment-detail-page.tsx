import { Landmark } from 'lucide-react'
import { useParams } from 'react-router'

import { usePrepaymentDetailData, type PrepaymentDetail } from '@/entities/settlement'
import { useT } from '@/shared/i18n'
import { formatDayHeading } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { Card, Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ErrorState } from '@/shared/ui/error-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { ListSkeleton } from '@/shared/ui/skeleton'

import { accountText, fill, formatMonthDay } from '../lib/settlement-format'
import { DetailDivider, DetailRow, DetailRows } from '../ui/detail-rows'
import { PrepaymentStatusBadge } from '../ui/status-badges'
import { NOWRAP_AMOUNT_CLASS } from '../ui/nowrap-amount'
import { WRAP_ROW_CLASS } from '../ui/wrap-row'

/** `/settlement/prepayments/:id`: 선지급 한 건. 금액·이용료·상환 진행과 정산금 차감 일정. */
export function PrepaymentDetailPage() {
  const t = useT()
  const { id = '' } = useParams()
  const { data, error, isPending, refetch } = usePrepaymentDetailData(id)

  return (
    <Page>
      <PageHeader title={t('settle.pre.detail.title')} backTo="/settlement/prepayments" />
      <PageContent>
        {isPending ? (
          <ListSkeleton rows={4} icon={false} />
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

function DetailBody({ detail }: { detail: PrepaymentDetail }) {
  const t = useT()
  const locale = useLocale()
  const account = accountText(detail.account, t('settle.account'), t('settle.accountLabel'))
  const remaining = detail.repayTotal - detail.repaidAmount
  const percent = detail.repayTotal > 0 ? Math.round((detail.repaidAmount / detail.repayTotal) * 100) : 0

  return (
    <>
      <Card>
        <div className="flex flex-col items-start gap-2">
          <PrepaymentStatusBadge status={detail.status} />
          <p className={NOWRAP_AMOUNT_CLASS}>
            <Amount value={detail.amount} />
          </p>
        </div>
        {detail.status !== 'requested' && (
          // 상환 진행 막대. 글자로도 같은 정보를 보여주므로 막대는 보조다.
          <div
            role="progressbar"
            aria-label={t('settle.pre.detail.repaid')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-success" style={{ width: `${percent}%` }} />
          </div>
        )}
        <DetailRows>
          <DetailRow
            label={t('settle.pre.detail.requestedDate')}
            value={formatDayHeading(detail.requestedDate, locale)}
          />
          {detail.paidDate && (
            <DetailRow label={t('settle.pre.detail.paidDate')} value={formatDayHeading(detail.paidDate, locale)} />
          )}
          <DetailRow label={t('settle.pre.detail.amount')} value={<Amount value={detail.amount} />} />
          <DetailRow label={t('settle.pre.detail.fee')} value={<Amount value={detail.fee} />} />
          <DetailRow label={t('settle.pre.detail.repayTotal')} value={<Amount value={detail.repayTotal} />} />
          <DetailRow label={t('settle.pre.detail.repaid')} value={<Amount value={detail.repaidAmount} />} />
          <DetailDivider />
          <DetailRow strong label={t('settle.pre.detail.remaining')} value={<Amount value={remaining} />} />
        </DetailRows>
      </Card>

      <Section title={t('settle.pre.detail.schedule')} padding={detail.repayments.length > 0 ? 'list' : 'none'}>
        {detail.repayments.length > 0 ? (
          <RowList inset="none">
            {detail.repayments.map((entry) => (
              <li key={entry.date}>
                <ListRow
                  className={WRAP_ROW_CLASS}
                  title={formatDayHeading(entry.date, locale)}
                  badge={
                    <Badge tone={entry.done ? 'success' : 'neutral'}>
                      {t(entry.done ? 'settle.pre.detail.done' : 'settle.pre.detail.upcoming')}
                    </Badge>
                  }
                  value={<Amount value={-entry.amount} />}
                />
              </li>
            ))}
          </RowList>
        ) : (
          <EmptyState title={t('settle.pre.detail.noSchedule')} className="py-8" />
        )}
      </Section>

      {detail.paidDate && (
        <Section title={t('settle.pre.detail.account')} padding="list">
          <ListRow
            icon={Landmark}
            title={
              <>
                <span aria-hidden>{account.text}</span>
                <span className="sr-only">{account.label}</span>
              </>
            }
            description={fill(t('settle.pre.paidOn'), { date: formatMonthDay(detail.paidDate, locale) })}
          />
        </Section>
      )}

      <Notice>{t('settle.pre.detail.notice')}</Notice>
    </>
  )
}
