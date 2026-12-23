import {
  CANCEL_REJECT_REASON_LABEL,
  CANCEL_REQUEST_STATUS_BADGE,
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  issuerLabelKey,
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHOD_ICON,
  useCancelRequestData,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { CARD_DIVIDER_CLASS, Section } from '@/shared/ui/card'
import { receiptIcon } from '@/shared/ui/color-icons'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { StatusMark } from '@/shared/ui/status-mark'
import { Timeline } from '@/shared/ui/timeline'

/**
 * `/transactions/cancel-requests/:id`: 취소 요청 한 건의 처리 상태와 원거래 링크.
 * [상호 + 취소 요청 금액(큰 글자) + 상태] → [처리 상태 타임라인] → [원거래 + 원거래 보기]. 요청 금액·취소 방식·거절 사유는 위 카드와 안내가 이미 말하므로 줄로 다시 쓰지 않는다.
 */
export function CancelRequestPage({ id }: { id: string }) {
  const t = useT()
  const locale = useLocale()
  const query = useCancelRequestData(id)
  const { data: item, error } = query

  const body = () => {
    if (!item) {
      if (error) return <DetailError error={error} query={query} />
      return <DetailSkeleton />
    }
    const badge = CANCEL_REQUEST_STATUS_BADGE[item.status]
    const partial = item.cancelAmount < item.originalAmount
    const pending = item.status === 'requested' || item.status === 'processing'
    return (
      <>
        <DetailHero
          caption={item.merchantName}
          amount={item.cancelAmount}
          icon={PAYMENT_METHOD_ICON[item.method]}
          sample
          query={query}
        >
          {/* 상태와 취소 방식은 서로 다른 값이라 가운뎃점으로 나눈다(회색 글자 둘이 붙으면 "처리 중 부분 취소" 한 말로 읽힌다). */}
          <MetaLine
            className="text-sm text-muted-foreground"
            items={[
              <StatusMark key="status" label={t(badge.label)} tone={badge.tone} />,
              t(partial ? 'tx.cancel.partial' : 'tx.cancel.full'),
            ]}
          />
        </DetailHero>

        {item.status === 'rejected' && (
          <Notice tone="warning" title={t('tx.cancel.rejectedTitle')}>
            {item.rejectReason ? t(CANCEL_REJECT_REASON_LABEL[item.rejectReason]) : t('tx.cancel.rejectedUnknown')}
          </Notice>
        )}
        {pending && <Notice>{t('tx.cancel.pendingNotice')}</Notice>}

        <Section title={t('tx.cancel.progress')}>
          <Timeline
            items={[
              {
                key: 'requested',
                title: t('tx.cancelStatus.requested'),
                description: formatDateTime(item.requestedAt, locale),
                state: 'done',
              },
              // 처리 시각은 처리된 뒤에만 있다. 기다리는 동안은 날짜를 지어내지 않고 빈 점만 둔다.
              pending
                ? { key: 'waiting', title: t('tx.cancel.waitingStep'), state: 'upcoming' }
                : {
                    key: 'processed',
                    title: t(badge.label),
                    description: item.processedAt !== null && formatDateTime(item.processedAt, locale),
                    state: item.status === 'rejected' ? 'attention' : 'done',
                  },
            ]}
          />
        </Section>

        <Section title={t('tx.cancel.originalSection')} padding="list">
          <DetailList
            items={[
              { label: t('tx.detail.approvedAt'), value: formatDateTime(item.transactionApprovedAt, locale) },
              { label: t('tx.cancel.originalAmount'), value: <Amount value={item.originalAmount} /> },
              { label: t('tx.detail.method'), value: t(PAYMENT_METHOD_LABEL[item.method]) },
              item.issuer !== null && { label: t(issuerLabelKey(item.method)), value: item.issuer },
            ]}
          />
          <RowList inset="none" className={CARD_DIVIDER_CLASS}>
            <li>
              <ListRow
                to={`/transactions/history/${encodeURIComponent(item.transactionId)}`}
                icon={receiptIcon}
                title={t('tx.cancel.viewOriginal')}
              />
            </li>
          </RowList>
        </Section>
      </>
    )
  }

  return (
    <Page>
      <PageHeader title={t('tx.cancel.title')} backTo="/transactions/cancel-requests" />
      <PageContent>{body()}</PageContent>
    </Page>
  )
}
