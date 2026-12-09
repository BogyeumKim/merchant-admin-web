import { useState } from 'react'
import { useSearchParams } from 'react-router'

import { Badge, type BadgeTone } from '@/shared/ui/badge'
import { Card, CardTitle, Section } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { PageContent, PageHeader } from '@/shared/ui/page'

import { previewPath, type PreviewFeature, type PreviewStatus, type Scenario } from '../scenarios'
import { allMerchants, resolveScope, scopedFeature, type DummyMerchant, type ScopeData } from '../scope'
import { MerchantResults, MerchantSearchField } from '../ui/merchant-search'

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

type ScreenProps = { scenario: Scenario; scope: ScopeData }

/**
 * 가맹점 정보 하나: 범위 안 가맹점 목록 → 상세. 결제 요청과 같은 규칙으로 1곳이면 목록을 건너뛴다.
 * 상세는 상호·MID·상태·결제 유형·결제 서비스 상태만. 정산 정보는 "준비 중" 자리.
 */
export function MerchantScreen({ scenario, scope }: ScreenProps) {
  const [params] = useSearchParams()
  // 상세 데이터(시안: 더미 전체에서 찾는다. 실제는 상세 API).
  const merchant =
    allMerchants(scenario).find((item) => item.mid === params.get('mid')) ??
    (scope.totalCount === 1 ? scope.merchants[0] : undefined)

  return merchant ? (
    <MerchantDetail
      scenario={scenario}
      merchant={merchant}
      backTo={previewPath(scope.totalCount > 1 ? 'merchant' : 'menu', scenario.id)}
    />
  ) : (
    <MerchantList scenario={scenario} scope={scope} />
  )
}

type DetailProps = { scenario: Scenario; merchant: DummyMerchant; backTo: string }

function MerchantDetail({ scenario, merchant, backTo }: DetailProps) {
  // 가맹점 한 곳만의 범위로 기능 상태를 계산한다(거래 탭과 같은 함수).
  const own = resolveScope(scenario, { nodes: [], mid: merchant.mid })

  return (
    <>
      <PageHeader title="가맹점 정보" backTo={backTo} />
      <PageContent>
        <Card>
          <div className="flex flex-col gap-1">
            <p className="text-2xl font-bold">{merchant.name}</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">{merchant.mid}</span>
              {merchant.suspended ? <Badge tone="warning">이용 정지</Badge> : <Badge tone="success">정상</Badge>}
            </div>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-base">
            <dt className="text-muted-foreground">결제 유형</dt>
            <dd className="text-right font-medium">{merchant.paymentType}</dd>
          </dl>
        </Card>

        <Section title="결제 서비스" padding="list">
          <RowList inset="none">
            {(Object.keys(FEATURE_LABELS) as PreviewFeature[]).map((feature) => {
              const badge = STATUS_BADGE[scopedFeature(scenario, own, feature).status]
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

/** 가맹점 정보 목록: 결제 요청 고르기와 같은 서버 검색 + 무한 스크롤(기능 조건 없이 범위 안 전체). 수는 이 화면이 받은 응답으로만. */
function MerchantList({ scenario }: ScreenProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <>
      <PageHeader title="가맹점 정보" backTo={previewPath('menu', scenario.id)} />
      <PageContent className="gap-4">
        <div className="sticky top-14 z-[5] -mx-gutter bg-background px-gutter pt-1 pb-2">
          <MerchantSearchField value={keyword} onChange={setKeyword} />
        </div>
        <MerchantResults
          filters={{ scenarioId: scenario.id, nodes: [] }}
          keyword={keyword}
          action={{ kind: 'link', to: (merchant) => previewPath('merchant', scenario.id, { mid: merchant.mid }) }}
        />
      </PageContent>
    </>
  )
}
