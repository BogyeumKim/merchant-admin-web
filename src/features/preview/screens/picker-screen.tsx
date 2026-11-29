import { useState } from 'react'
import { Store } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'

import { AmountField } from '@/shared/ui/amount-field'
import { BottomActionBar } from '@/shared/ui/bottom-action-bar'
import { Button } from '@/shared/ui/button'
import { Card, Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { PageContent, PageHeader } from '@/shared/ui/page'
import { TextField } from '@/shared/ui/text-field'

import { previewPath, type PreviewFeature, type Scenario } from '../scenarios'
import { usableMerchants, type DummyMerchant, type ScopeData } from '../scope'

const FEATURES = {
  sms: { feature: 'smsRequest', title: '문자로 결제 요청', send: '문자 보내기' },
  kakao: { feature: 'kakaoRequest', title: '카카오톡으로 결제 요청', send: '카카오톡 보내기' },
  keyin: { feature: 'keyinRequest', title: '카드번호로 결제', send: '다음' },
} as const satisfies Record<string, { feature: PreviewFeature; title: string; send: string }>

const isFeatureKey = (value: string | null): value is keyof typeof FEATURES =>
  value !== null && Object.keys(FEATURES).includes(value)

/**
 * 결제 요청 흐름 하나: 범위 안에서 쓸 수 있는 가맹점만 검색해 고르기 → 입력 폼.
 * 규칙은 "쓸 수 있는 가맹점이 1곳이면 고르기를 건너뛴다" 하나뿐이다(가맹점 1곳 계정은 늘 건너뛴다).
 * 고른 가맹점은 주소(`mid`)에 둬서 뒤로가기가 고르기 단계로 돌아가게 한다.
 */
export function PickerScreen({ scenario, scope }: { scenario: Scenario; scope: ScopeData }) {
  const [params] = useSearchParams()
  const rawKey = params.get('feature')
  const key = isFeatureKey(rawKey) ? rawKey : 'sms'
  const def = FEATURES[key]
  const usable = usableMerchants(scenario, scope, def.feature)
  const selected =
    usable.find((merchant) => merchant.mid === params.get('mid')) ?? (usable.length === 1 ? usable[0] : undefined)
  const backTo = previewPath('transactions', scenario.id)

  if (usable.length === 0) {
    return (
      <>
        <PageHeader title={def.title} backTo={backTo} />
        <PageContent>
          <Notice title="이 범위에서는 쓸 수 있는 가맹점이 없어요">
            거래 탭에서는 이 행을 누르면 안내 시트가 열려요.
          </Notice>
        </PageContent>
      </>
    )
  }

  return selected ? (
    <RequestForm
      title={def.title}
      sendLabel={def.send}
      merchant={selected}
      changeTo={usable.length > 1 ? previewPath('picker', scenario.id, { feature: key }) : undefined}
      backTo={backTo}
    />
  ) : (
    <MerchantSearch scenario={scenario} featureKey={key} usable={usable} title={def.title} backTo={backTo} />
  )
}

type MerchantSearchProps = {
  scenario: Scenario
  featureKey: string
  usable: DummyMerchant[]
  title: string
  backTo: string
}

function MerchantSearch({ scenario, featureKey, usable, title, backTo }: MerchantSearchProps) {
  const [keyword, setKeyword] = useState('')
  const query = keyword.trim().toLowerCase()
  const found = usable.filter(
    (merchant) => query === '' || merchant.name.includes(query) || merchant.mid.toLowerCase().includes(query),
  )

  return (
    <>
      <PageHeader title={title} backTo={backTo} />
      <PageContent>
        <div className="flex flex-col gap-1 px-1">
          <p className="text-2xl font-bold">어느 가맹점으로 보낼까요?</p>
          <p className="text-sm text-muted-foreground tabular-nums">이 기능을 쓸 수 있는 {usable.length}곳만 보여요</p>
        </div>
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
                    to={previewPath('picker', scenario.id, { feature: featureKey, mid: merchant.mid })}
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

type RequestFormProps = {
  title: string
  sendLabel: string
  merchant: DummyMerchant
  /** 여러 곳 중 고른 경우 "바꾸기" 링크. */
  changeTo?: string
  backTo: string
}

/** 입력 폼 네 칸. 시안이라 보내지 않고 안내만 띄운다. */
function RequestForm({ title, sendLabel, merchant, changeTo, backTo }: RequestFormProps) {
  const [amount, setAmount] = useState<number | null>(null)
  const [tried, setTried] = useState(false)

  return (
    <>
      <PageHeader title={title} backTo={backTo} />
      <PageContent>
        <Card padding="none" className="flex items-center gap-3 px-6 py-4">
          <Store className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-xs text-muted-foreground">보내는 가맹점</span>
            <span className="text-base font-semibold">{merchant.name}</span>
            <span className="text-sm text-muted-foreground">{merchant.mid}</span>
          </div>
          {changeTo && (
            <Link
              to={changeTo}
              replace
              className="inline-flex min-h-11 shrink-0 items-center px-2 text-sm font-semibold text-action-text"
            >
              바꾸기
            </Link>
          )}
        </Card>
        <Card>
          <AmountField label="금액" value={amount} onValueChange={setAmount} placeholder="0" />
          <TextField label="상품명" placeholder="예: 샘플 상품 A" />
          <TextField label="고객 성명" autoComplete="off" />
          <TextField label="고객 번호" type="tel" inputMode="tel" autoComplete="off" hint="숫자만 입력해요" />
        </Card>
        {tried && (
          <Notice tone="info" role="status" title="시안이라 보내지 않아요">
            실제 화면에서는 입력을 확인한 뒤 고객에게 결제 링크를 보내요.
          </Notice>
        )}
      </PageContent>
      <BottomActionBar>
        <Button size="lg" className="w-full" onClick={() => setTried(true)}>
          {sendLabel}
        </Button>
      </BottomActionBar>
    </>
  )
}
