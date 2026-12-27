import { useNavigate } from 'react-router'

import { useFeatureGate } from '@/entities/merchant'
import {
  DeliveryNote,
  LINK_STATUSES,
  LINK_STATUS_BADGE,
  usePaymentRequestListData,
  usePaymentRequestSummaryData,
  type PaymentRequestChannel,
  type PaymentRequestFilters,
  type PaymentRequestSummary,
} from '@/entities/payment-request'
import { exceptionBadge, ListBody, useListConditions } from '@/widgets/scoped-list'
import { useT } from '@/shared/i18n'
import { formatTime } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useLocale } from '@/shared/model/prefs-store'
import { Amount } from '@/shared/ui/amount'
import { Button } from '@/shared/ui/button'
import { ListRow, RowName } from '@/shared/ui/list-row'
import { MetaLine } from '@/shared/ui/meta-line'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'
import { StatusMark } from '@/shared/ui/status-mark'

import { LIST_KINDS } from '../list/list-kinds'
import { CHANNEL_CONFIG, detailPath, requestPath } from '../payment-request/channel'

const KIND = { sms: LIST_KINDS.smsHistory, kakao: LIST_KINDS.kakaoHistory } as const

const getSentAt = (item: PaymentRequestSummary) => item.sentAt
const getId = (item: PaymentRequestSummary) => item.id

/** `/transactions/sms-history`, `/transactions/kakao-history`. 같은 화면이고 채널만 다르다. */
export function PaymentRequestHistoryPage({ channel }: { channel: PaymentRequestChannel }) {
  const t = useT()
  return (
    <Page pullToRefresh>
      <PageHeader title={t(KIND[channel].title)} backTo="/transactions" />
      <PageContent>
        <HistoryBody channel={channel} />
      </PageContent>
    </Page>
  )
}

export const SmsHistoryPage = () => <PaymentRequestHistoryPage channel="sms" />
export const KakaoHistoryPage = () => <PaymentRequestHistoryPage channel="kakao" />

function HistoryBody({ channel }: { channel: PaymentRequestChannel }) {
  const t = useT()
  const locale = useLocale()
  const navigate = useNavigate()
  const kind = KIND[channel]
  // 내역은 기능이 꺼져도 열리지만 새로 보내기는 쓸 수 있을 때만 권한다.
  const canSend = useFeatureGate({
    requires: CHANNEL_CONFIG[channel].feature,
    permission: 'paymentRequestAllowed',
  }).available
  const state = useListConditions(kind)
  const { conditions } = state
  const filters: PaymentRequestFilters = {
    channel,
    ...state.range,
    scope: state.scopeFilter,
    statuses: LINK_STATUSES.filter((value) => conditions.statuses.includes(value)),
    minAmount: conditions.min ?? undefined,
    maxAmount: conditions.max ?? undefined,
    sort: conditions.sort,
    query: state.search.query,
  }
  const query = usePaymentRequestListData(filters)
  const summary = usePaymentRequestSummaryData(filters)

  return (
    <ListBody
      kind={kind}
      state={state}
      query={query}
      totalQuery={summary}
      getTime={getSentAt}
      getKey={getId}
      // 아무 조건 없이 비었으면 보내기로, 보낼 수 없으면 틀의 [3개월로 보기]로 안내한다(조건을 바꿨다면 틀이 [조건 초기화]를 준다).
      emptyAction={
        canSend ? (
          <Button
            variant="tonal"
            onClick={() => {
              if (tryAcquireNavigation()) void navigate(requestPath(channel))
            }}
          >
            {t(CHANNEL_CONFIG[channel].requestTitleKey)}
          </Button>
        ) : undefined
      }
      // 큰 글씨에서 금액·배지가 제목 아래로 내려가는 처리는 공용 ListRow(컨테이너 쿼리)가 맡는다.
      renderRow={(item, { showMerchant }) => (
        <ListRow
          to={detailPath(channel, item.id)}
          icon={CHANNEL_CONFIG[channel].icon}
          chevron={false}
          title={<RowName>{item.productName}</RowName>}
          description={
            <span className="flex flex-col gap-1">
              {/*
                받는 사람(가린 이름 + 가린 번호)은 한 토큰이다: 따로 두면 이름 길이에 따라 번호만 다음 줄로 떨어져 줄마다 다르게
                꺾였다. 한 덩이면 시각 옆에 들어가거나 통째로 다음 줄로 내려가 모든 줄이 같은 모양이다.
              */}
              <MetaLine
                className="tabular-nums"
                items={[
                  formatTime(item.sentAt, locale),
                  [item.maskedCustomerName, item.maskedPhone].filter(Boolean).join(' '),
                ]}
              />
              <DeliveryNote channel={channel} delivery={item.delivery} />
            </span>
          }
          caption={showMerchant ? <RowName>{item.merchantName ?? item.merchantId}</RowName> : undefined}
          value={<Amount value={item.amount} />}
          // 링크 상태가 이 목록의 정보라 모든 줄에 둔다(평상은 회색 글자, 만료만 배지).
          valueDescription={exceptionBadge(
            kind,
            item.linkStatus,
            <StatusMark
              label={t(LINK_STATUS_BADGE[item.linkStatus].label)}
              tone={LINK_STATUS_BADGE[item.linkStatus].tone}
            />,
          )}
        />
      )}
    />
  )
}
