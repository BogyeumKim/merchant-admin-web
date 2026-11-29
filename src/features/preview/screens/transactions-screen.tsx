import { useState } from 'react'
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

import { ScopeChip } from '../ui/scope-chip'
import { previewPath, type FeatureState, type PreviewFeature, type PreviewStatus, type Scenario } from '../scenarios'

/** 행 하나의 정의. `feature`가 없으면 늘 쓸 수 있는 조회 메뉴. */
type RowDef = {
  id: string
  title: string
  icon: LucideIcon
  feature?: PreviewFeature
  /** 쓸 수 있을 때 오른쪽 작은 숫자. */
  counter?: (scenario: Scenario) => string | undefined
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
        counter: (s) => `오늘 ${s.counters.today.toLocaleString('ko-KR')}건`,
        to: () => '/transactions/history',
      },
      {
        id: 'failed',
        title: '거래 실패 내역',
        icon: CircleX,
        counter: (s) => (s.counters.failedToday > 0 ? `오늘 ${s.counters.failedToday}건` : undefined),
        to: () => '/transactions/failed',
      },
      {
        id: 'cancel-requests',
        title: '거래 취소 요청 내역',
        icon: Undo2,
        feature: 'cancelRequest',
        counter: (s) => (s.counters.cancelPending > 0 ? `처리 중 ${s.counters.cancelPending}건` : undefined),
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

/** 상태별 표(사용자 결정 표 그대로). available은 표시할 것이 없다. */
const BLOCKED: Record<
  Exclude<PreviewStatus, 'available'>,
  { badge: string; tone: 'neutral' | 'warning'; reason?: string; sheetBody: (s: Scenario) => string }
> = {
  unavailable: {
    badge: '미사용',
    tone: 'neutral',
    reason: '영업담당자에게 문의하면 사용할 수 있어요',
    sheetBody: () => '지금은 이 기능을 쓰지 않는 가맹점이에요. 영업담당자에게 문의하면 사용할 수 있어요.',
  },
  suspended: {
    badge: '이용 정지',
    tone: 'warning',
    reason: '가맹점 이용이 정지됐어요',
    sheetBody: () => '가맹점 이용이 정지돼 지금은 쓸 수 없어요. 자세한 내용은 영업담당자에게 문의해 주세요.',
  },
  notApplicable: {
    badge: '이용 불가',
    tone: 'neutral',
    sheetBody: (s) => `${s.paymentType} 가맹점은 쓸 수 없어요.`,
  },
}

const ALWAYS: FeatureState = { status: 'available' }

export function TransactionsScreen({ scenario }: { scenario: Scenario }) {
  const [params, setParams] = useSearchParams()
  // 시트는 주소(`sheet=행 id`)로 연다: 캡처·공유할 때 바로 열린 모습을 볼 수 있게.
  const openId = params.get('sheet')
  const openRow = SECTIONS.flatMap((section) => section.rows).find((row) => row.id === openId)
  const openState = openRow?.feature ? scenario.features[openRow.feature] : undefined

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
      <PageHeader title="거래" />
      <PageContent className="gap-8">
        {scenario.merchantCount > 1 && <ScopeChip scenario={scenario} />}
        {SECTIONS.map((section) => (
          <Section key={section.title} title={section.title} padding="list">
            <RowList>
              {section.rows.map((row) => (
                <li key={row.id}>
                  <FeatureRow
                    row={row}
                    state={row.feature ? scenario.features[row.feature] : ALWAYS}
                    scenario={scenario}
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
        state={openState}
        scenario={scenario}
        onOpenChange={(open) => !open && setSheet(null)}
      />
    </>
  )
}

type FeatureRowProps = { row: RowDef; state: FeatureState; scenario: Scenario; onBlockedPress: () => void }

/**
 * 행 하나. 쓸 수 있으면 화면 이동 + 작은 숫자, 막혔으면 아이콘만 흐리게 + 배지 + (있으면) 이유 줄 + 시트.
 * 글자는 늘 보통 색(대비 4.5 이상). 막힌 행도 누를 수 있는 버튼이라 aria-disabled를 쓰지 않는다.
 */
function FeatureRow({ row, state, scenario, onBlockedPress }: FeatureRowProps) {
  if (state.status === 'available') {
    const counter = row.counter?.(scenario)
    const where = state.count !== undefined ? `${state.count}곳에서 쓸 수 있어요` : undefined
    return (
      <ListRow
        icon={row.icon}
        title={row.title}
        description={where}
        valueDescription={
          counter && <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">{counter}</span>
        }
        to={row.to(scenario)}
      />
    )
  }

  const blocked = BLOCKED[state.status]
  return (
    <ListRow
      leading={<BlockedIcon icon={row.icon} locked={state.status === 'notApplicable'} />}
      title={row.title}
      badge={<Badge tone={blocked.tone}>{blocked.badge}</Badge>}
      description={blocked.reason}
      onClick={onBlockedPress}
      aria-haspopup="dialog"
      aria-label={[row.title, blocked.badge, blocked.reason].filter(Boolean).join(', ')}
    />
  )
}

/** 흐린 아이콘. 이용 불가면 오른쪽 아래에 작은 자물쇠를 겹친다. */
function BlockedIcon({ icon, locked }: { icon: LucideIcon; locked: boolean }) {
  return (
    <span className="relative inline-flex">
      <IconBadge icon={icon} muted />
      {locked && (
        <span
          aria-hidden
          className="absolute -right-1 -bottom-1 inline-flex size-5 items-center justify-center rounded-full bg-card"
        >
          <Lock className="size-3.5 text-muted-foreground" strokeWidth={2.25} />
        </span>
      )}
    </span>
  )
}

type BlockedSheetProps = {
  title: string | undefined
  state: FeatureState | undefined
  scenario: Scenario
  onOpenChange: (open: boolean) => void
}

/** 막힌 행 안내 시트(하나). 버튼은 닫기 하나뿐. 이용 불가는 사실만 쓰고 약속·문의 문구를 넣지 않는다. */
function BlockedSheet({ title, state, scenario, onOpenChange }: BlockedSheetProps) {
  const status = state && state.status !== 'available' ? state.status : null
  const current = title !== undefined && status ? { title, status } : null
  // 닫히는 동안에도 내용이 남아 있게 마지막 값을 쓴다(닫힘 애니메이션 중 빈 시트 방지).
  const [last, setLast] = useState<typeof current>(null)
  if (current && (last?.title !== current.title || last.status !== current.status)) setLast(current)
  const shown = current ?? last

  return (
    <Sheet open={current !== null} onOpenChange={onOpenChange}>
      <SheetContent>
        {shown && (
          <>
            <SheetHeader>
              <Badge tone={BLOCKED[shown.status].tone}>{BLOCKED[shown.status].badge}</Badge>
              <SheetTitle>{shown.title}</SheetTitle>
              <SheetDescription>{BLOCKED[shown.status].sheetBody(scenario)}</SheetDescription>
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
