import { useEffect, useState } from 'react'
import {
  CircleX,
  CreditCard,
  FileText,
  History,
  Lock,
  MessageCircle,
  MessageSquareText,
  ReceiptText,
  Send,
  Undo2,
  type LucideIcon,
} from 'lucide-react'
import { useSearchParams } from 'react-router'

import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Section } from '@/shared/ui/card'
import { IconBadge } from '@/shared/ui/icon-badge'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { PageContent, PageHeader } from '@/shared/ui/page'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet'

import { useBlockedHint, usePreviewActions } from '../model/preview-store'
import { previewPath, type BlockedStatus, type PreviewFeature, type Scenario } from '../scenarios'
import { scaled, scopedFeature, whereText, type ScopeData, type ScopedFeature } from '../scope'
import { NEUTRAL_RING } from '../ui/neutral-ring'
import { ScopeBar } from '../ui/scope-bar'

type ScreenProps = { scenario: Scenario; scope: ScopeData }

/** 행 하나의 정의. `feature`가 없으면 늘 쓸 수 있는 조회 메뉴. */
type RowDef = {
  id: string
  title: string
  icon: LucideIcon
  feature?: PreviewFeature
  /** 쓸 수 있을 때 오른쪽 작은 숫자(0이면 숨김). */
  counter?: { label: string; value: (counters: Scenario['counters']) => number }
  /** 쓸 수 있을 때 가는 곳. */
  to: (scenario: Scenario) => string
}

const pickerTo = (feature: string) => (scenario: Scenario) => previewPath('picker', scenario.id, { feature })

/** 거래 탭 세 묶음. 순서 고정(카탈로그와 같음). */
const SECTIONS: { title: string; rows: RowDef[] }[] = [
  {
    title: '조회',
    rows: [
      {
        id: 'history',
        title: '거래내역',
        icon: ReceiptText,
        counter: { label: '오늘', value: (c) => c.today },
        to: () => '/transactions/history',
      },
      {
        id: 'failed',
        title: '거래 실패 내역',
        icon: CircleX,
        counter: { label: '오늘', value: (c) => c.failedToday },
        to: () => '/transactions/failed',
      },
      {
        id: 'cancel-requests',
        title: '거래 취소 요청 내역',
        icon: Undo2,
        feature: 'cancelRequest',
        counter: { label: '처리 중', value: (c) => c.cancelPending },
        to: () => '/transactions/cancel-requests',
      },
    ],
  },
  {
    title: '결제 받기',
    rows: [
      { id: 'sms', title: '문자로 결제 요청', icon: MessageSquareText, feature: 'smsRequest', to: pickerTo('sms') },
      {
        id: 'kakao',
        title: '카카오톡으로 결제 요청',
        icon: MessageCircle,
        feature: 'kakaoRequest',
        to: pickerTo('kakao'),
      },
      { id: 'keyin', title: '카드번호로 결제', icon: CreditCard, feature: 'keyinRequest', to: pickerTo('keyin') },
    ],
  },
  {
    title: '발송·발행 내역',
    rows: [
      {
        id: 'sms-history',
        title: '문자 발송 내역',
        icon: History,
        feature: 'smsRequest',
        to: () => '/transactions/sms-history',
      },
      {
        id: 'kakao-history',
        title: '카카오톡 발송 내역',
        icon: Send,
        feature: 'kakaoRequest',
        to: () => '/transactions/kakao-history',
      },
      {
        id: 'cash-receipts',
        title: '현금영수증 발행 내역',
        icon: FileText,
        feature: 'cashReceipt',
        to: () => '/transactions/cash-receipts',
      },
    ],
  },
]

/** 상태별 표(사용자 결정 표 그대로). 배지 안 자물쇠는 큰 글씨에서 아이콘 배지가 숨어도 보이게 하려고 배지에 둔다. */
const BLOCKED: Record<
  BlockedStatus,
  {
    badge: string
    tone: 'neutral' | 'warning'
    lock: boolean
    reason?: string
    sheetBody: (scope: ScopeData) => string
  }
> = {
  unavailable: {
    badge: '미사용',
    tone: 'neutral',
    lock: false,
    reason: '영업담당자에게 문의하면 사용할 수 있어요',
    sheetBody: () => '지금은 이 기능을 쓰지 않는 가맹점이에요. 영업담당자에게 문의하면 사용할 수 있어요.',
  },
  suspended: {
    badge: '이용 정지',
    tone: 'warning',
    lock: false,
    reason: '가맹점 이용이 정지됐어요',
    sheetBody: () => '가맹점 이용이 정지돼 지금은 쓸 수 없어요. 자세한 내용은 영업담당자에게 문의해 주세요.',
  },
  notApplicable: {
    badge: '이용 불가',
    tone: 'neutral',
    lock: true,
    sheetBody: (scope) => `${scope.paymentTypeLabel} 가맹점은 쓸 수 없어요.`,
  },
}

/** 조회 메뉴(기능 무관)는 범위 안 가맹점 수만큼 늘 쓸 수 있다. 기능이 없는 행이라 "N곳" 문구는 붙이지 않는다. */
const rowFeature = (row: RowDef, scenario: Scenario, scope: ScopeData): ScopedFeature =>
  row.feature ? scopedFeature(scenario, scope, row.feature) : { status: 'available', count: scope.merchants.length }

export function TransactionsScreen({ scenario, scope }: ScreenProps) {
  const [params, setParams] = useSearchParams()
  const { setPath } = usePreviewActions()
  // 홈의 "매출 상위 가맹점"에서 `mid`를 달고 들어오면 그 가맹점 범위로 바꾸고 주소에서는 지운다(이후 범위는 표시줄로 바꾼다).
  const linkedMid = params.get('mid')
  useEffect(() => {
    if (!linkedMid) return
    setPath(scenario.id, { nodes: [], mid: linkedMid })
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('mid')
        return next
      },
      { replace: true },
    )
  }, [linkedMid, scenario.id, setPath, setParams])
  // 시트는 주소(`sheet=행 id`)로 연다: 캡처·공유할 때 바로 열린 모습을 볼 수 있게.
  const openRow = SECTIONS.flatMap((section) => section.rows).find((row) => row.id === params.get('sheet'))
  const openFeature = openRow && rowFeature(openRow, scenario, scope)

  const setSheet = (id: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (id) next.set('sheet', id)
        else next.delete('sheet')
        return next
      },
      { replace: true },
    )

  return (
    <>
      <div className="px-gutter pt-4">
        <ScopeBar scenario={scenario} scope={scope} />
      </div>
      <PageHeader title="거래" />
      <PageContent className="gap-8">
        {SECTIONS.map((section) => (
          <Section key={section.title} title={section.title} padding="list">
            <RowList>
              {section.rows.map((row) => (
                <li key={row.id}>
                  <FeatureRow
                    row={row}
                    feature={rowFeature(row, scenario, scope)}
                    scenario={scenario}
                    scope={scope}
                    onBlockedPress={() => setSheet(row.id)}
                  />
                </li>
              ))}
            </RowList>
          </Section>
        ))}
      </PageContent>
      <BlockedSheet
        title={openRow?.title}
        status={openFeature && openFeature.status !== 'available' ? openFeature.status : undefined}
        scope={scope}
        onOpenChange={(open) => !open && setSheet(null)}
      />
    </>
  )
}

type FeatureRowProps = {
  row: RowDef
  feature: ScopedFeature
  scenario: Scenario
  scope: ScopeData
  onBlockedPress: () => void
}

/**
 * 행 하나. 쓸 수 있으면 화면 이동 + 작은 숫자 + (여러 곳이면) "N곳에서 쓸 수 있어요".
 * 막혔으면 아이콘만 흐리게 + 배지 + (있으면) 이유 줄 + 시트. 글자는 늘 보통 색(대비 4.5 이상).
 * 막힌 행도 누를 수 있는 버튼이라 aria-disabled를 쓰지 않는다. 계정 종류를 보지 않는다.
 */
function FeatureRow({ row, feature, scenario, scope, onBlockedPress }: FeatureRowProps) {
  const blockedHint = useBlockedHint()

  if (feature.status === 'available') {
    const count = row.counter ? scaled(row.counter.value(scenario.counters), scope) : 0
    return (
      <ListRow
        icon={row.icon}
        title={row.title}
        description={row.feature && whereText(scope, feature)}
        valueDescription={
          row.counter &&
          count > 0 && (
            <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
              {row.counter.label} {count.toLocaleString('ko-KR')}건
            </span>
          )
        }
        to={row.to(scenario)}
      />
    )
  }

  const blocked = BLOCKED[feature.status]
  return (
    <ListRow
      leading={<IconBadge icon={row.icon} muted />}
      title={row.title}
      // 배지는 늘 제목 아래 줄(부제 자리)에 둔다: 제목 길이에 따라 배지 위치가 행마다 달라지지 않게.
      description={
        <span className="flex flex-col items-start gap-1">
          <Badge tone={blocked.tone}>
            {blocked.lock && <Lock aria-hidden />}
            {blocked.badge}
          </Badge>
          {blocked.reason}
        </span>
      }
      chevron={blockedHint === 'chevron'}
      onClick={onBlockedPress}
      aria-haspopup="dialog"
      aria-label={[row.title, blocked.badge, blocked.reason].filter(Boolean).join(', ')}
    />
  )
}

type BlockedSheetProps = {
  title: string | undefined
  status: BlockedStatus | undefined
  scope: ScopeData
  onOpenChange: (open: boolean) => void
}

/** 막힌 행 안내 시트(하나). 버튼은 닫기 하나뿐. 이용 불가는 사실만 쓰고 약속·문의 문구를 넣지 않는다. */
function BlockedSheet({ title, status, scope, onOpenChange }: BlockedSheetProps) {
  const current = title !== undefined && status ? { title, status } : null
  // 닫히는 동안에도 내용이 남아 있게 마지막 값을 쓴다(닫힘 애니메이션 중 빈 시트 방지).
  const [last, setLast] = useState<typeof current>(null)
  if (current && (last?.title !== current.title || last.status !== current.status)) setLast(current)
  const shown = current ?? last

  return (
    <Sheet open={current !== null} onOpenChange={onOpenChange}>
      <SheetContent style={NEUTRAL_RING}>
        {shown && (
          <>
            <SheetHeader>
              <Badge tone={BLOCKED[shown.status].tone}>
                {BLOCKED[shown.status].lock && <Lock aria-hidden />}
                {BLOCKED[shown.status].badge}
              </Badge>
              <SheetTitle>{shown.title}</SheetTitle>
              <SheetDescription>{BLOCKED[shown.status].sheetBody(scope)}</SheetDescription>
            </SheetHeader>
            <SheetFooter>
              <SheetClose asChild>
                <Button size="lg" variant="secondary" className="w-full">
                  닫기
                </Button>
              </SheetClose>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
