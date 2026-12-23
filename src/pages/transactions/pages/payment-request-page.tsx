import { useState } from 'react'
import { CheckmarkCircle24Regular } from '@fluentui/react-icons/headless/svg/checkmark-circle'
import { useLocation, useNavigate } from 'react-router'

import { FeatureGate } from '@/entities/menu'
import {
  MerchantSearch,
  merchantSearchFilters,
  useMerchantSearchData,
  type FeatureKey,
  type MerchantListItem,
} from '@/entities/merchant'
import type { PaymentRequestChannel } from '@/entities/payment-request'
import { Message, useT } from '@/shared/i18n'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { Amount } from '@/shared/ui/amount'
import { BottomActionBar } from '@/shared/ui/bottom-action-bar'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Notice } from '@/shared/ui/notice'
import { BELOW_PAGE_HEADER_CLASS, Page, PageContent, PageHeader } from '@/shared/ui/page'
import { RefreshStatus } from '@/shared/ui/refresh-status'
import { ListSkeleton } from '@/shared/ui/skeleton'
import { ValueUnavailable } from '@/shared/ui/value-unavailable'

import { CHANNEL_CONFIG, historyPath } from '../payment-request/channel'
import { PaymentRequestForm, type SendingMerchant, type SentSummary } from '../payment-request/payment-request-form'
import { readPrefill, type PaymentRequestPrefill } from '../payment-request/prefill'

/** `/transactions/sms-request`, `/transactions/kakao-request`. 같은 화면이고 채널만 다르다. */
export function PaymentRequestPage({ channel }: { channel: PaymentRequestChannel }) {
  const t = useT()
  const config = CHANNEL_CONFIG[channel]

  return (
    <Page>
      <PageHeader title={t(config.requestTitleKey)} backTo="/transactions" />
      <FeatureGate feature={config.feature} frame={(content) => <PageContent>{content}</PageContent>}>
        <PaymentRequestFlow channel={channel} />
      </FeatureGate>
    </Page>
  )
}

/**
 * 이 페이지 로드를 구분하는 값. 브라우저는 새로고침해도 기록 상태를 남기므로, 다른 로드에서 만든 상태는 버리고
 * 고르기부터 보여 준다(앱을 다시 열거나 새로고침하면 처음부터).
 */
const PAGE_LOAD_ID = String(performance.timeOrigin)

/**
 * 고르기 → 폼으로 넘길 때 기록 상태(history state)에만 싣는 값. 상호·MID뿐이다.
 * 범위·가맹점 ID는 주소에 두지 않는다(주소는 nav.state로 앱에 전달되고 기록·공유에 남는다).
 */
type PickedState = { picked: SendingMerchant; loadId: string; prefill?: PaymentRequestPrefill }

const readPicked = (value: unknown): SendingMerchant | undefined => {
  if (typeof value !== 'object' || value === null || !('picked' in value) || !('loadId' in value)) return undefined
  const { picked, loadId } = value
  if (loadId !== PAGE_LOAD_ID || typeof picked !== 'object' || picked === null) return undefined
  if (!('merchantId' in picked) || typeof picked.merchantId !== 'string') return undefined
  const name = 'merchantName' in picked && typeof picked.merchantName === 'string' ? picked.merchantName : undefined
  return { merchantId: picked.merchantId, merchantName: name }
}

/**
 * 결제 요청 흐름: 쓸 수 있는 가맹점 고르기 → 입력 폼 → 완료.
 * 규칙은 하나: 이 기능을 쓸 수 있는(available) 가맹점이 1곳이면 고르기를 건너뛰고, 여러 곳이면 먼저 고른다.
 * 계정 종류로 나누지 않는다(수는 가맹점 검색 첫 페이지의 totalCount. 같은 키라 고르기 목록이 그 캐시를 그대로 쓴다).
 *
 * 고르면 같은 경로에 기록 상태만 다른 항목을 push한다(주소는 그대로). 그래서 뒤로가기는 고르기로 돌아오고,
 * [바꾸기]도 뒤로가기라 기록이 쌓이지 않는다. 상태가 없으면(새로고침·직접 연 주소) 고르기부터 보여 준다.
 * 폼 입력(고객 이름·번호 포함)은 화면 상태에만 있으므로 [바꾸기]로 고르기에 다녀오면 비워진다
 * (루트 레이아웃이 화면 전환마다 `location.key`로 화면을 새로 그린다).
 */
function PaymentRequestFlow({ channel }: { channel: PaymentRequestChannel }) {
  const t = useT()
  const config = CHANNEL_CONFIG[channel]
  const navigate = useNavigate()
  const location = useLocation()
  const fromPicker = readPicked(location.state)
  // 실패한 결제에서 넘어온 금액·상품명(기록 상태, 검사를 통과한 값만). 고르기를 거쳐도 이어 받는다.
  const prefill = readPrefill(location.state)

  const [sent, setSent] = useState<SentSummary | null>(null)
  // "하나 더 보내기"는 폼을 새로 그려 입력을 비운다.
  const [formKey, setFormKey] = useState(0)

  const usable = useMerchantSearchData(merchantSearchFilters(config.feature))
  const total = usable.data?.pages[0]?.totalCount
  const multiple = total !== undefined && total > 1

  if (usable.isPending) {
    return (
      <PageContent>
        <ListSkeleton rows={3} />
      </PageContent>
    )
  }
  if (usable.isError && !usable.data) {
    // 보낼 가맹점을 몰라 입력 폼은 열 수 없다. 오류 화면 대신 보내는 가맹점 자리(카드)에 값만 "-"를 두고
    // "불러오지 못했어요 ↻" 줄로 다시 불러온다(배너·[다시 시도] 버튼 없음).
    return (
      <PageContent>
        <Card className="gap-1">
          <span className="text-xs text-muted-foreground">{t('paylink.form.merchant')}</span>
          <ValueUnavailable className="text-base font-semibold" />
          <RefreshStatus
            updatedAt={usable.dataUpdatedAt}
            refreshing={usable.isFetching}
            failed
            onRefresh={() => void usable.refetch()}
          />
        </Card>
      </PageContent>
    )
  }

  const single = total === 1 ? usable.data.pages[0]?.items[0] : undefined
  if (!multiple && !single) {
    // 계정 전체 기준으로는 쓸 수 있다고 했지만 지금 목록에는 없다(그 사이 바뀜 등).
    return (
      <PageContent>
        <NoUsableMerchant />
      </PageContent>
    )
  }

  const merchant: SendingMerchant | undefined = single ?? fromPicker

  const select = (picked: MerchantListItem) => {
    if (!tryAcquireNavigation()) return
    const pickedState: PickedState = {
      picked: { merchantId: picked.merchantId, merchantName: picked.merchantName },
      loadId: PAGE_LOAD_ID,
      prefill,
    }
    void navigate({ pathname: location.pathname, search: location.search }, { state: pickedState })
  }

  // 폼 항목은 늘 고르기 항목 위에 push된 것이라 뒤로가기면 고르기로 돌아간다.
  const changeMerchant = () => {
    if (!tryAcquireNavigation()) return
    void navigate(-1)
  }

  if (!merchant) return <MerchantStep channel={channel} feature={config.feature} onSelect={select} />

  if (sent) {
    return (
      <SentView
        channel={channel}
        sent={sent}
        onSendAnother={() => {
          setSent(null)
          setFormKey((key) => key + 1)
        }}
      />
    )
  }

  return (
    <PaymentRequestForm
      key={formKey}
      channel={channel}
      merchant={merchant}
      onChangeMerchant={multiple ? changeMerchant : undefined}
      onSent={setSent}
      // "하나 더 보내기"(formKey > 0)는 빈 폼에서 시작한다.
      prefill={formKey === 0 ? prefill : undefined}
    />
  )
}

/** "어느 가맹점에서 보낼까요?": 이 기능을 쓸 수 있는 가맹점만 서버 검색으로 고른다. */
function MerchantStep({
  channel,
  feature,
  onSelect,
}: {
  channel: PaymentRequestChannel
  feature: FeatureKey
  onSelect: (merchant: MerchantListItem) => void
}) {
  const t = useT()
  return (
    <PageContent className="gap-4">
      <div className="flex flex-col gap-1 px-1 pt-2">
        <h2 className="text-2xl font-bold tracking-tight">{t('paylink.picker.title')}</h2>
        <p className="text-sm text-muted-foreground">{t(`paylink.picker.description.${channel}`)}</p>
      </div>
      <MerchantSearch
        feature={feature}
        onSelect={onSelect}
        stickyClassName={`${BELOW_PAGE_HEADER_CLASS} bg-background`}
      />
    </PageContent>
  )
}

function NoUsableMerchant() {
  const t = useT()
  return <Notice title={t('paylink.noMerchant')} />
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
          <CheckmarkCircle24Regular className="size-14 text-success" aria-hidden />
          <p className="text-2xl font-bold">
            <Amount value={sent.amount} />
          </p>
          <p className="text-lg font-semibold">{t('paylink.sent.title')}</p>
          <p className="text-sm break-words text-muted-foreground">{sent.productName}</p>
          {/*
            어디로 보냈는지 다시 확인할 수 있게 가린 번호를 둔다(잘못 보냈으면 발송 내역에서 찾는다).
            번호는 한 덩이로 둔다: 큰 글씨에서 "010- / ****-1234"처럼 하이픈에서 꺾이면 번호가 둘로 읽힌다.
          */}
          <p className="text-sm text-muted-foreground tabular-nums">
            <Message
              k="paylink.sent.to"
              vars={{ phone: <span className="whitespace-nowrap">{sent.maskedPhone}</span> }}
            />
          </p>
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
        <Button size="lg" variant="tonal" className="w-full" onClick={onSendAnother}>
          {t('paylink.sent.sendAnother')}
        </Button>
      </BottomActionBar>
    </>
  )
}
