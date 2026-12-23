import { useState } from 'react'
import type { FluentIcon } from '@fluentui/react-icons/headless'
import { ArrowCircleLeft24Regular } from '@fluentui/react-icons/headless/svg/arrow-circle-left'
import { Chat24Regular } from '@fluentui/react-icons/headless/svg/chat'
import { Comment24Regular } from '@fluentui/react-icons/headless/svg/comment'
import { DismissCircle24Regular } from '@fluentui/react-icons/headless/svg/dismiss-circle'
import { DocumentText24Regular } from '@fluentui/react-icons/headless/svg/document-text'
import { History24Regular } from '@fluentui/react-icons/headless/svg/history'
import { LockClosed24Regular } from '@fluentui/react-icons/headless/svg/lock-closed'
import { Payment24Regular } from '@fluentui/react-icons/headless/svg/payment'
import { Receipt24Regular } from '@fluentui/react-icons/headless/svg/receipt'
import { Send24Regular } from '@fluentui/react-icons/headless/svg/send'
import { useSearchParams } from 'react-router'

import { Badge } from '@/shared/ui/badge'
import { BOTTOM_SHEET_CLASS, SHEET_HEADER_CLASS, SHEET_TITLE_CLASS, SheetCloseButton } from '@/shared/ui/bottom-sheet'
import { Section } from '@/shared/ui/card'
import { IconBadge } from '@/shared/ui/icon-badge'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { PageContent, PageHeader } from '@/shared/ui/page'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/shared/ui/sheet'

import { useBlockedHint } from '../model/preview-store'
import { previewPath, type BlockedStatus, type PreviewFeature, type Scenario } from '../scenarios'
import { EMPTY_PATH, resolveScope, scopedFeature, type ScopeData, type ScopedFeature } from '../scope'

type ScreenProps = { scenario: Scenario; scope: ScopeData }

/** 행 하나의 정의. `feature`가 없으면 늘 쓸 수 있는 조회 메뉴. */
type RowDef = {
  id: string
  title: string
  icon: FluentIcon
  feature?: PreviewFeature
  /** 쓸 수 있을 때 가는 곳. */
  to: (scenario: Scenario) => string
}

const listTo =
  (kind: string, extra: Record<string, string> = {}) =>
  (scenario: Scenario) =>
    previewPath('list', scenario.id, { kind, ...extra })
const pickerTo = (feature: string) => (scenario: Scenario) => previewPath('picker', scenario.id, { feature })

/**
 * 거래 탭 세 묶음. 순서 고정(카탈로그와 같음).
 * 메뉴 리스트는 데이터를 조회하지 않는다(행 숫자·"N곳" 없음, references 19-4). 범위는 목록 화면의 필터 시트에서 고른다(20절).
 */
const SECTIONS: { title: string; rows: RowDef[] }[] = [
  {
    title: '조회',
    rows: [
      { id: 'history', title: '거래내역', icon: Receipt24Regular, to: listTo('sales') },
      { id: 'failed', title: '거래 실패 내역', icon: DismissCircle24Regular, to: listTo('failed') },
      {
        id: 'cancel-requests',
        title: '거래 취소 요청 내역',
        icon: ArrowCircleLeft24Regular,
        feature: 'cancelRequest',
        to: listTo('cancelRequests'),
      },
    ],
  },
  {
    title: '결제 받기',
    rows: [
      { id: 'sms', title: '문자로 결제 요청', icon: Comment24Regular, feature: 'smsRequest', to: pickerTo('sms') },
      {
        id: 'kakao',
        title: '카카오톡으로 결제 요청',
        icon: Chat24Regular,
        feature: 'kakaoRequest',
        to: pickerTo('kakao'),
      },
      { id: 'keyin', title: '카드번호로 결제', icon: Payment24Regular, feature: 'keyinRequest', to: pickerTo('keyin') },
    ],
  },
  {
    title: '발송·발행 내역',
    rows: [
      {
        id: 'sms-history',
        title: '문자 발송 내역',
        icon: History24Regular,
        feature: 'smsRequest',
        to: listTo('payRequests', { channel: 'sms' }),
      },
      {
        id: 'kakao-history',
        title: '카카오톡 발송 내역',
        icon: Send24Regular,
        feature: 'kakaoRequest',
        to: listTo('payRequests', { channel: 'kakao' }),
      },
      {
        id: 'cash-receipts',
        title: '현금영수증 발행 내역',
        icon: DocumentText24Regular,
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

/** 조회 메뉴(기능 무관)는 늘 쓸 수 있다. 메뉴 상태는 계정 전체 기준(범위는 목록 화면에서 고른다). */
const rowFeature = (row: RowDef, scenario: Scenario, scope: ScopeData): ScopedFeature =>
  row.feature ? scopedFeature(scenario, scope, row.feature) : { status: 'available', count: scope.merchants.length }

function BlockedBadge({ status }: { status: BlockedStatus }) {
  const blocked = BLOCKED[status]
  return (
    <Badge tone={blocked.tone}>
      {blocked.lock && <LockClosed24Regular aria-hidden />}
      {blocked.badge}
    </Badge>
  )
}

export function TransactionsScreen({ scenario }: ScreenProps) {
  // 메뉴 상태는 계정 전체 기준이다(범위는 목록 화면의 필터 시트에서 고른다).
  const scope = resolveScope(scenario, EMPTY_PATH)
  const [params, setParams] = useSearchParams()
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

type FeatureRowProps = { row: RowDef; feature: ScopedFeature; scenario: Scenario; onBlockedPress: () => void }

/**
 * 행 하나. 기능 상태만으로 그린다: 쓸 수 있으면 화면 이동, 막혔으면 아이콘만 흐리게 + 부제 줄에 배지(+이유) + 시트.
 * 글자는 늘 보통 색(대비 4.5 이상). 막힌 행도 누를 수 있는 버튼이라 aria-disabled를 쓰지 않는다. 계정 종류를 보지 않는다.
 */
function FeatureRow({ row, feature, scenario, onBlockedPress }: FeatureRowProps) {
  const blockedHint = useBlockedHint()

  if (feature.status === 'available') return <ListRow icon={row.icon} title={row.title} to={row.to(scenario)} />

  const blocked = BLOCKED[feature.status]
  return (
    <ListRow
      leading={<IconBadge icon={row.icon} muted />}
      title={row.title}
      // 배지는 늘 제목 아래 줄(부제 자리)에 둔다: 제목 길이에 따라 배지 위치가 행마다 달라지지 않게.
      description={
        <span className="flex flex-col items-start gap-1">
          <BlockedBadge status={feature.status} />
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

/**
 * 막힌 행 안내 시트(하나). shadcn 기본 Sheet를 그대로 쓴다.
 * 이용 불가는 사실만 쓰고 약속·문의 문구를 넣지 않는다.
 */
function BlockedSheet({ title, status, scope, onOpenChange }: BlockedSheetProps) {
  const current = title !== undefined && status ? { title, status } : null
  // 닫히는 동안에도 내용이 남아 있게 마지막 값을 쓴다(닫힘 애니메이션 중 빈 시트 방지).
  const [last, setLast] = useState<typeof current>(null)
  if (current && (last?.title !== current.title || last.status !== current.status)) setLast(current)
  const shown = current ?? last

  return (
    <Sheet open={current !== null} onOpenChange={onOpenChange}>
      {/* shadcn 기본 Sheet(side="bottom") + 사용처 className. 닫기는 헤더 [닫기]·바깥 탭·Esc·뒤로가기. 주 동작이 없어 하단 버튼을 두지 않는다. */}
      <SheetContent side="bottom" showCloseButton={false} className={BOTTOM_SHEET_CLASS}>
        {shown && (
          <>
            <SheetHeader className={SHEET_HEADER_CLASS}>
              <SheetTitle className={SHEET_TITLE_CLASS}>{shown.title}</SheetTitle>
              <SheetCloseButton />
            </SheetHeader>
            <div className="flex flex-col items-start gap-3 px-6 pb-8">
              <BlockedBadge status={shown.status} />
              <SheetDescription className="text-base text-foreground">
                {BLOCKED[shown.status].sheetBody(scope)}
              </SheetDescription>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
