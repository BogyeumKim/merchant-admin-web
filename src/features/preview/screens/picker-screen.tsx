import { useId, useState } from 'react'
import { Store } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'

import { formatNumber } from '@/shared/lib/format'
import { tryAcquireNavigation } from '@/shared/lib/navigation-lock'
import { useLocale } from '@/shared/model/prefs-store'
import { Button } from '@/shared/ui/button'
import { Card, Section } from '@/shared/ui/card'
import { IconBadge } from '@/shared/ui/icon-badge'
import { Notice } from '@/shared/ui/notice'
import { PageContent, PageHeader } from '@/shared/ui/page'
import { TextField } from '@/shared/ui/text-field'

import { useKeyboardInset } from '../lib/use-keyboard-inset'
import { previewPath, type PreviewFeature, type Scenario } from '../scenarios'
import { allMerchants, scopedFeature, usableMerchants, type DummyMerchant, type ScopeData } from '../scope'
import { MerchantResults, MerchantSearchField } from '../ui/merchant-search'

const FEATURES = {
  sms: { feature: 'smsRequest', title: '문자로 결제 요청', channel: '문자 결제 요청', send: '문자 보내기' },
  kakao: {
    feature: 'kakaoRequest',
    title: '카카오톡으로 결제 요청',
    channel: '카카오톡 결제 요청',
    send: '카카오톡 보내기',
  },
  keyin: { feature: 'keyinRequest', title: '카드번호로 결제', channel: '카드번호 결제', send: '다음' },
} as const satisfies Record<string, { feature: PreviewFeature; title: string; channel: string; send: string }>

const isFeatureKey = (value: string | null): value is keyof typeof FEATURES =>
  value !== null && Object.keys(FEATURES).includes(value)

const failParam = (value: string | null) => (value === 'first' || value === 'next' ? value : undefined)

/**
 * 결제 요청 흐름 하나: 쓸 수 있는 가맹점만 서버 검색으로 고르기 → 입력 폼.
 * 규칙은 "쓸 수 있는 가맹점이 1곳이면 고르기를 건너뛴다" 하나뿐이다(수는 기능 상태 요약의 available 수).
 * 고른 가맹점은 주소(`mid`)에 둬서 뒤로가기가 고르기 단계로 돌아가게 한다.
 */
export function PickerScreen({ scenario, scope }: { scenario: Scenario; scope: ScopeData }) {
  const [params] = useSearchParams()
  const rawKey = params.get('feature')
  const key = isFeatureKey(rawKey) ? rawKey : 'sms'
  const def = FEATURES[key]
  const usableCount = scopedFeature(scenario, scope, def.feature).count
  const backTo = previewPath('transactions', scenario.id)
  // 고른 가맹점 정보(시안: 더미 전체에서 찾는다. 실제는 고를 때 받은 행을 넘긴다).
  const mid = params.get('mid')
  const picked =
    usableCount === 1
      ? usableMerchants(scope, def.feature)[0]
      : allMerchants(scenario).find((merchant) => merchant.mid === mid)

  if (usableCount === 0) {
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

  return picked ? (
    <RequestForm
      title={def.title}
      sendLabel={def.send}
      merchant={picked}
      changeTo={usableCount > 1 ? previewPath('picker', scenario.id, { feature: key }) : undefined}
      backTo={backTo}
    />
  ) : (
    <>
      <PageHeader title={def.title} backTo={backTo} />
      <PageContent className="gap-4">
        <div className="flex flex-col gap-1 px-1 pt-2">
          <h2 className="text-2xl font-bold tracking-tight">어느 가맹점에서 보낼까요?</h2>
          <p className="text-sm text-muted-foreground">{def.channel}을 쓸 수 있는 가맹점만 보여요</p>
        </div>
        <PickerSearch
          scenarioId={scenario.id}
          feature={def.feature}
          fail={failParam(params.get('fail'))}
          linkTo={(merchant) => previewPath('picker', scenario.id, { feature: key, mid: merchant.mid })}
        />
      </PageContent>
    </>
  )
}

type PickerSearchProps = {
  scenarioId: string
  feature: PreviewFeature
  fail?: 'first' | 'next'
  linkTo: (merchant: { mid: string }) => string
}

function PickerSearch({ scenarioId, feature, fail, linkTo }: PickerSearchProps) {
  const [keyword, setKeyword] = useState('')
  return (
    <>
      {/* 검색칸은 목록을 내려도 헤더 아래에 붙어 있다(긴 목록에서 다시 찾기 쉽게). */}
      <div className="sticky top-14 z-[5] -mx-gutter bg-background px-gutter pt-1 pb-2">
        <MerchantSearchField value={keyword} onChange={setKeyword} />
      </div>
      <MerchantResults
        filters={{ scenarioId, feature, nodes: [], fail }}
        keyword={keyword}
        action={{ kind: 'link', to: linkTo }}
      />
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

/**
 * 입력 폼: 보내는 가맹점(맨 위, 바꾸기) → 큰 금액 → 결제 정보(상품명) → 고객 정보(이름·휴대폰 번호) → 하단 고정 주 버튼.
 * 시안이라 보내지 않고 안내만 띄운다. 버튼은 키보드가 올라오면 키보드 바로 위로 올라간다.
 */
function RequestForm({ title, sendLabel, merchant, changeTo, backTo }: RequestFormProps) {
  const [amount, setAmount] = useState<number | null>(null)
  const [tried, setTried] = useState(false)
  const keyboardInset = useKeyboardInset()

  return (
    <>
      <PageHeader title={title} backTo={backTo} />
      {/* 포커스된 칸이 하단 버튼에 가리지 않게 스크롤 여백을 둔다. */}
      <PageContent className="[&_input]:scroll-mt-20 [&_input]:scroll-mb-32">
        {/* 큰 글씨로 좁아지면 아이콘을 숨기고 [바꾸기]를 아래 줄로 내린다(상호가 한 글자씩 꺾이지 않게). */}
        <Card padding="none" className="@container flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
          <span className="flex @max-[20rem]:hidden">
            <IconBadge icon={Store} />
          </span>
          <div className="flex min-w-0 flex-1 basis-40 flex-col">
            <span className="text-xs text-muted-foreground">보내는 가맹점</span>
            <span className="text-lg font-bold">{merchant.name}</span>
            <span className="text-sm text-muted-foreground tabular-nums">{merchant.mid}</span>
          </div>
          {changeTo && (
            <Button asChild variant="secondary" size="sm" className="rounded-full px-4">
              <Link
                to={changeTo}
                replace
                onClick={(event) => {
                  if (!tryAcquireNavigation()) event.preventDefault()
                }}
                aria-label={`보내는 가맹점 바꾸기, 지금 ${merchant.name}`}
              >
                바꾸기
              </Link>
            </Button>
          )}
        </Card>

        <Card className="gap-2">
          <HeroAmountField value={amount} onValueChange={setAmount} />
        </Card>

        <Section title="결제 정보">
          <TextField label="상품명" placeholder="예: 샘플 상품 A" />
        </Section>

        <Section title="고객 정보">
          <div className="flex flex-col gap-5">
            <TextField label="고객 이름" autoComplete="off" />
            <TextField
              label="휴대폰 번호"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              hint="숫자만 입력해요. 이 번호로 결제 링크를 보내요."
            />
          </div>
        </Section>

        {tried && (
          <Notice tone="info" role="status" title="시안이라 보내지 않아요">
            실제 화면에서는 입력을 확인한 뒤 고객에게 결제 링크를 보내요.
          </Notice>
        )}
      </PageContent>

      {/* 공용 BottomActionBar와 같은 모양 + 키보드 높이만큼 올리기(iOS). */}
      <div
        className="sticky z-10 mt-auto flex flex-col gap-2 bg-background px-gutter pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
        style={{ bottom: keyboardInset }}
      >
        <Button size="lg" className="w-full" onClick={() => setTried(true)}>
          {sendLabel}
        </Button>
      </div>
    </>
  )
}

/**
 * 큰 금액 입력(토스 송금 화면처럼 금액이 화면의 주인공). 공용 AmountField와 같은 규칙(숫자만, 천 단위 쉼표, 숫자 키패드)에
 * 글자 크기만 키웠다. 라벨은 늘 보인다. 큰 글씨에서는 화면 폭에 맞춰 줄어든다(Amount hero와 같은 상한).
 */
function HeroAmountField({
  value,
  onValueChange,
}: {
  value: number | null
  onValueChange: (value: number | null) => void
}) {
  const id = useId()
  const locale = useLocale()
  return (
    <>
      <label htmlFor={id} className="text-sm font-semibold text-muted-foreground">
        요청 금액<span className="sr-only">(원)</span>
      </label>
      <div className="flex items-baseline gap-1 border-b-2 border-input pb-2 transition-colors focus-within:border-ink">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          enterKeyHint="next"
          autoComplete="off"
          placeholder="0"
          value={value === null ? '' : formatNumber(value, locale)}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '')
            onValueChange(digits === '' ? null : Number(digits))
          }}
          className="min-w-0 flex-1 bg-transparent text-[length:min(var(--text-3xl),9vw)] leading-[1.25] font-bold tracking-tight tabular-nums outline-none placeholder:text-muted-foreground/60"
        />
        <span aria-hidden className="text-[length:min(var(--text-2xl),7vw)] leading-[1.25] font-bold">
          원
        </span>
      </div>
    </>
  )
}
