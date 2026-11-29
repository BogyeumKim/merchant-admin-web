import { useState } from 'react'
import { CircleCheck } from 'lucide-react'
import { useNavigate } from 'react-router'

import { FeatureGate } from '@/entities/menu'
import type { PaymentRequestChannel } from '@/entities/payment-request'
import { useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Amount } from '@/shared/ui/amount'
import { BottomActionBar } from '@/shared/ui/bottom-action-bar'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { CHANNEL_CONFIG, historyPath } from '../payment-request/channel'
import { PaymentRequestForm, type SentSummary } from '../payment-request/payment-request-form'

/** `/transactions/sms-request`, `/transactions/kakao-request`. 같은 화면이고 채널만 다르다. */
export function PaymentRequestPage({ channel }: { channel: PaymentRequestChannel }) {
  const t = useT()
  const config = CHANNEL_CONFIG[channel]
  const [sent, setSent] = useState<SentSummary | null>(null)
  // "하나 더 보내기"는 폼을 새로 그려 입력을 비운다.
  const [formKey, setFormKey] = useState(0)

  return (
    <Page>
      <PageHeader title={t(config.requestTitleKey)} backTo="/transactions" />
      <FeatureGate feature={config.feature} frame={(content) => <PageContent>{content}</PageContent>}>
        {sent ? (
          <SentView
            channel={channel}
            sent={sent}
            onSendAnother={() => {
              setSent(null)
              setFormKey((key) => key + 1)
            }}
          />
        ) : (
          <PaymentRequestForm key={formKey} channel={channel} onSent={setSent} />
        )}
      </FeatureGate>
    </Page>
  )
}

function SentView({
  channel,
  sent,
  onSendAnother,
}: {
  channel: PaymentRequestChannel
  sent: SentSummary
  onSendAnother: () => void
}) {
  const t = useT()
  const navigate = useNavigate()

  return (
    <>
      <PageContent>
        <Card className="items-center py-10 text-center" role="status">
          <CircleCheck className="size-14 text-success" strokeWidth={1.75} aria-hidden />
          <p className="text-2xl font-bold">
            <Amount value={sent.amount} />
          </p>
          <p className="text-lg font-semibold">{t('paylink.sent.title')}</p>
          <p className="text-sm break-words text-muted-foreground">{sent.productName}</p>
        </Card>
      </PageContent>
      <BottomActionBar>
        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            if (!tryAcquireNavigation()) return
            // 뒤로 갔을 때 완료 화면으로 돌아오지 않게 바꿔 끼운다.
            void navigate(historyPath(channel), { replace: true })
          }}
        >
          {t('paylink.sent.viewHistory')}
        </Button>
        <Button size="lg" variant="ghost" className="w-full" onClick={onSendAnother}>
          {t('paylink.sent.sendAnother')}
        </Button>
      </BottomActionBar>
    </>
  )
}
