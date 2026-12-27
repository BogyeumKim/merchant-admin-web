import { useNavigate } from 'react-router'

import { useFeatureGate } from '@/entities/merchant'
import type { PaymentRequestChannel } from '@/entities/payment-request'
import {
  cardIssuerText,
  DetailError,
  DetailHero,
  DetailList,
  DetailSkeleton,
  formatInstallment,
  PAY_TYPE_LABEL,
  useFailedTransactionData,
  type FailedTransaction,
} from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { formatDateTime } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useLocale } from '@/shared/model/prefs-store'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Section } from '@/shared/ui/card'
import { creditCardIcon } from '@/shared/ui/color-icons'
import { Notice } from '@/shared/ui/notice'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { requestPath } from '../payment-request/channel'
import type { PaymentRequestPrefill } from '../payment-request/prefill'

/**
 * `/transactions/failed/:id`: 실패한 결제 시도 한 건.
 * [상호 + 큰 금액 + "실패"] → [안내: 결제사 결과 문구 + 다음에 할 일] → [결제 정보: 시도 시각 · 응답 코드 · …].
 * 사유는 안내 한 곳에만 쓴다(사유 줄·"실패 사유" 묶음을 따로 두면 같은 말이 세 번 나온다).
 * 안내 아래 [다시 결제 요청](화면의 주 버튼 하나): 고객이 다른 카드로 낼 수 있게 결제 요청 화면을 금액·상품명을 채워 연다.
 */
export function FailedTransactionPage({ id }: { id: string }) {
  const t = useT()
  const locale = useLocale()
  const query = useFailedTransactionData(id)
  const { data: item, error } = query

  const body = () => {
    if (!item) {
      if (error) return <DetailError error={error} query={query} />
      return <DetailSkeleton />
    }
    const issuer = cardIssuerText(t, item)
    return (
      <>
        <DetailHero
          caption={item.merchantName ?? item.merchantId}
          amount={item.amount}
          icon={creditCardIcon}
          query={query}
        >
          <Badge tone="warning">{t('tx.failed.badge')}</Badge>
        </DetailHero>

        <Notice tone="warning" title={item.reasonMessage ?? t('tx.failed.noReason')}>
          {t('tx.failed.hint')}
        </Notice>
        <RetryRequestButton item={item} />

        <Section title={t('tx.detail.paymentSection')} padding="list">
          <DetailList
            items={[
              { label: t('tx.failed.attemptedAt'), value: formatDateTime(item.attemptedAt, locale) },
              // 응답 코드는 카드사·고객센터 문의용이라 사유 안내와 따로 결제 정보에 둔다.
              item.responseCode !== undefined && { label: t('tx.failed.responseCode'), value: item.responseCode },
              item.payType !== undefined && { label: t('tx.detail.payType'), value: t(PAY_TYPE_LABEL[item.payType]) },
              issuer !== undefined && { label: t('tx.detail.issuer'), value: issuer },
              item.maskedCardNo !== undefined && { label: t('tx.detail.cardLast4'), value: item.maskedCardNo },
              item.installmentMonths !== undefined && {
                label: t('tx.detail.installment'),
                value: formatInstallment(t, item.installmentMonths, locale),
              },
              item.productName !== undefined && { label: t('tx.detail.product'), value: item.productName },
              item.terminalNo !== undefined && { label: t('tx.detail.terminalNo'), value: item.terminalNo },
            ]}
          />
        </Section>
      </>
    )
  }

  return (
    <Page>
      <PageHeader title={t('tx.failed.title')} backTo="/transactions/failed" />
      <PageContent>{body()}</PageContent>
    </Page>
  )
}

/**
 * [다시 결제 요청]. 문자·카카오톡 결제 요청 중 쓸 수 있는(available) 기능이 있을 때만 보인다(기능 상태는 읽기만 한다).
 * 채널: 실패 거래에는 어느 채널로 받은 결제인지 값이 없어(서버 계약 없음) 문자가 먼저이고, 문자를 쓸 수 없으면 카카오톡.
 * TODO(서버 계약): 실패 거래에 원래 요청 채널이 오면 그 채널을 먼저 고른다.
 * 금액·상품명은 주소가 아니라 기록 상태로 넘긴다(받는 쪽 `readPrefill`이 다시 검사한다). 고객 정보는 넘기지 않는다.
 * 레이아웃: 하단 고정 바 대신 안내 바로 아래에 둔다(넓은 창에서는 상세가 오른쪽 칸이라 화면 하단 고정 바가 두 칸에 걸친다).
 */
function RetryRequestButton({ item }: { item: FailedTransaction }) {
  const t = useT()
  const navigate = useNavigate()
  const sms = useFeatureGate({ requires: 'smsRequest', permission: 'paymentRequestAllowed' })
  const kakao = useFeatureGate({ requires: 'kakaoRequest', permission: 'paymentRequestAllowed' })
  const channel: PaymentRequestChannel | null = sms.available ? 'sms' : kakao.available ? 'kakao' : null
  if (!channel) return null

  const retry = () => {
    if (!tryAcquireNavigation()) return
    const prefill: PaymentRequestPrefill = { amount: item.amount, productName: item.productName }
    void navigate(requestPath(channel), { state: { prefill } })
  }

  return (
    <Button size="lg" className="w-full" onClick={retry}>
      {t('tx.failed.retryRequest')}
    </Button>
  )
}
