import { useState } from 'react'
import { Store } from 'lucide-react'
import { useSearchParams } from 'react-router'

import { Badge, type BadgeTone } from '@/shared/ui/badge'
import { Card, CardTitle, Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { PageContent, PageHeader } from '@/shared/ui/page'
import { TextField } from '@/shared/ui/text-field'

import { dummyMerchants, previewPath, type PreviewFeature, type PreviewStatus, type Scenario } from '../scenarios'

const FEATURE_LABELS: Record<PreviewFeature, string> = {
  smsRequest: '문자로 결제 요청',
  kakaoRequest: '카카오톡으로 결제 요청',
  keyinRequest: '카드번호로 결제',
  cashReceipt: '현금영수증 발행',
  cancelRequest: '거래 취소 요청',
}

const STATUS_BADGE: Record<PreviewStatus, { label: string; tone: BadgeTone }> = {
  available: { label: '사용 중', tone: 'success' },
  unavailable: { label: '미사용', tone: 'neutral' },
  suspended: { label: '이용 정지', tone: 'warning' },
  notApplicable: { label: '이용 불가', tone: 'neutral' },
}

/**
 * 가맹점 정보: 단일이면 바로 상세, 여러 곳이면 목록(검색) → 상세(`mid`).
 * 상세는 상호·MID·상태·결제 유형·결제 서비스 상태만. 정산 정보는 "준비 중" 자리.
 */
export function MerchantScreen({ scenario }: { scenario: Scenario }) {
  const [params] = useSearchParams()
  const mid = params.get('mid')
  const multi = scenario.merchantCount > 1
  const menuPath = previewPath('menu', scenario.id)

  if (multi && !mid) return <MerchantList scenario={scenario} backTo={menuPath} />

  const merchant = dummyMerchants(scenario.merchantCount).find((item) => item.mid === mid) ?? dummyMerchants(1)[0]
  if (!merchant) return null
  const paymentType = multi ? merchant.paymentType : scenario.paymentType

  return (
    <>
      <PageHeader title="가맹점 정보" backTo={multi ? previewPath('merchant', scenario.id) : menuPath} />
      <PageContent>
        <Card>
          <div className="flex flex-col gap-1">
            <p className="text-2xl font-bold">{merchant.name}</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">{merchant.mid}</span>
              {scenario.merchantSuspended ? (
                <Badge tone="warning">이용 정지</Badge>
              ) : (
                <Badge tone="success">정상</Badge>
              )}
            </div>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-base">
            <dt className="text-muted-foreground">결제 유형</dt>
            <dd className="text-right font-medium">{paymentType}</dd>
          </dl>
        </Card>

        <Section title="결제 서비스" padding="list">
          <RowList inset="none">
            {(Object.keys(FEATURE_LABELS) as PreviewFeature[]).map((feature) => {
              // 여러 곳이면 고른 가맹점의 상태를 따로 알 수 없어 시안에서는 사용 중으로 그린다.
              const status = multi ? 'available' : scenario.features[feature].status
              const badge = STATUS_BADGE[status]
              return (
                <li key={feature}>
                  <ListRow title={FEATURE_LABELS[feature]} trailing={<Badge tone={badge.tone}>{badge.label}</Badge>} />
                </li>
              )
            })}
          </RowList>
        </Section>

        <Card>
          <CardTitle>정산 정보</CardTitle>
          <p className="text-sm text-muted-foreground">준비 중이에요. 정산 주기·계좌는 서버 계약 뒤에 보여 드려요.</p>
        </Card>
      </PageContent>
    </>
  )
}

function MerchantList({ scenario, backTo }: { scenario: Scenario; backTo: string }) {
  const [keyword, setKeyword] = useState('')
  const query = keyword.trim().toLowerCase()
  const found = dummyMerchants(scenario.merchantCount).filter(
    (merchant) => query === '' || merchant.name.includes(query) || merchant.mid.toLowerCase().includes(query),
  )

  return (
    <>
      <PageHeader title="가맹점 정보" backTo={backTo} />
      <PageContent>
        <TextField
          label="가맹점 검색"
          type="search"
          placeholder="가맹점명 또는 MID"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        {found.length === 0 ? (
          <EmptyState title="찾는 가맹점이 없어요" description="가맹점명이나 MID를 다시 확인해 주세요." />
        ) : (
          <Section title={`${found.length}곳`} padding="list">
            <RowList>
              {found.slice(0, 30).map((merchant) => (
                <li key={merchant.mid}>
                  <ListRow
                    icon={Store}
                    title={merchant.name}
                    description={`${merchant.mid} · ${merchant.paymentType}`}
                    to={previewPath('merchant', scenario.id, { mid: merchant.mid })}
                  />
                </li>
              ))}
            </RowList>
          </Section>
        )}
      </PageContent>
    </>
  )
}
