import { BuildingShop24Regular } from '@fluentui/react-icons/headless/svg/building-shop'
import { Chat24Regular } from '@fluentui/react-icons/headless/svg/chat'
import { DismissCircle24Regular } from '@fluentui/react-icons/headless/svg/dismiss-circle'
import { Megaphone24Regular } from '@fluentui/react-icons/headless/svg/megaphone'
import { MoneyHand24Regular } from '@fluentui/react-icons/headless/svg/money-hand'
import { Open24Regular } from '@fluentui/react-icons/headless/svg/open'
import { QuestionCircle24Regular } from '@fluentui/react-icons/headless/svg/question-circle'
import { Receipt24Regular } from '@fluentui/react-icons/headless/svg/receipt'

import { Amount } from '@/shared/ui/amount'
import { Badge } from '@/shared/ui/badge'
import { Card, CardTitle, Section } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { PageContent } from '@/shared/ui/page'

import { previewPath, type HomeListKind, type Scenario } from '../scenarios'
import { EMPTY_PATH, resolveScope, scaled, scopeLabel, type ScopeData } from '../scope'

/** 금액은 건수에 고정 단가를 곱한 더미(누가 봐도 가짜인 값). */
const UNIT = 31_200
const WEEK = [0.62, 0.8, 0.71, 0.95, 1, 0.58, 0.77] as const
const WEEK_LABELS = ['월', '화', '수', '목', '금', '토', '일'] as const

type ScreenProps = { scenario: Scenario; scope: ScopeData }

/** 홈 아래 목록은 서버가 주는 kind로만 고른다(계정 종류를 보지 않는다). */
const HOME_LISTS: Record<HomeListKind, (props: ScreenProps & { todayAmount: number }) => React.ReactNode> = {
  recentTransactions: RecentTransactions,
  topMerchants: TopMerchants,
}

/**
 * 앱 홈 예시 하나. 실제로는 앱(네이티브)이 그리는 화면이라 맨 위에 그 표시를 둔다.
 * 순서: 상단 바(범위 이름) → 오늘 매출 → 타일 2개 → 오늘 결제 실패(0이 아닐 때) → (선지급 배너) → 최근 7일 → 목록(kind) → 고객지원.
 */
export function HomeScreen({ scenario }: ScreenProps) {
  // 홈은 늘 계정 전체를 본다(거래 탭에서 고른 범위와 무관). 그래서 제목 자리 표시도 누를 수 없는 정적 글자다.
  const scope = resolveScope(scenario, EMPTY_PATH)
  const { name, count } = scopeLabel(scope)
  const today = scaled(scenario.counters.today, scope)
  const failedToday = scaled(scenario.counters.failedToday, scope)
  const canceled = Math.round(today / 15)
  const todayAmount = (today - canceled) * UNIT
  const HomeList = HOME_LISTS[scenario.home.list]

  return (
    <>
      <p className="mx-gutter mt-3 rounded-md border border-dashed border-input px-3 py-2 text-center text-sm font-semibold text-muted-foreground">
        앱 네이티브 화면 예시(웹이 그리지 않아요)
      </p>
      {/* 상단 바 제목 자리에 범위 이름(1곳이면 가맹점 이름, 여러 곳이면 "전체 가맹점 · N곳"). */}
      <header className="flex min-h-14 items-center gap-2 px-gutter pt-4 pb-2">
        <BuildingShop24Regular className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <h1 className="min-w-0 text-lg font-semibold tabular-nums">
          {name}
          {count}
        </h1>
      </header>
      <PageContent>
        {/* 오늘 매출: 금액이 주인공. 실패 건수는 같은 카드 아래 한 줄(따로 떨어진 카드를 만들지 않음). */}
        <Card padding="none" className="flex flex-col">
          <div className="flex flex-col gap-1 p-6">
            <p className="text-sm font-medium text-muted-foreground">오늘 매출</p>
            <Amount value={todayAmount} size="hero" />
            <p className="text-sm text-muted-foreground tabular-nums">
              승인 {(today - canceled).toLocaleString('ko-KR')}건 · 취소 {canceled.toLocaleString('ko-KR')}건 · 오후
              2:30 기준
            </p>
          </div>
          {failedToday > 0 && (
            <div className="border-t border-border">
              <ListRow
                icon={DismissCircle24Regular}
                title="오늘 결제 실패"
                value={`${failedToday.toLocaleString('ko-KR')}건`}
                to={previewPath('transactions', scenario.id)}
              />
            </div>
          )}
        </Card>

        {/*
          타일 두 개는 높이가 같고(grid 기본 stretch), 한 칸이 10rem보다 좁아지면 한 줄에 하나씩 쌓는다(금액을 줄이거나
          줄바꿈하지 않게). 10rem = 17px 굵은 10자리 금액("1,632,034,600원" 약 114px) + 좌우 여백 32px에 여유를 둔 값.
          rem이라 큰 글씨에서는 같은 화면에서도 쌓인다. 실측(100% 글꼴): 320·360px는 쌓이고 390·412px는 2칸.
        */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3">
          <Tile label="입금 예정" sub="내일" value={Math.round(todayAmount * 0.97)} />
          <Tile label="이번 달 매출" sub="11월 1일부터" value={todayAmount * 23} />
        </div>

        {scenario.home.prepayBanner && (
          <Card className="flex-row items-center gap-4">
            <MoneyHand24Regular className="size-6 shrink-0 text-ink" aria-hidden />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="flex flex-wrap items-center gap-2 text-base font-semibold">
                정산 전에 먼저 받아 보세요
                {/* 보일지 말지는 서버 값 하나. 조건(단일 + 정산 D+1)은 기존 앱에서 온 참고안이다. */}
                <Badge>참고안</Badge>
              </p>
              <p className="text-sm text-muted-foreground">선지급 신청 가능 금액을 확인해요</p>
            </div>
          </Card>
        )}

        <Card>
          <CardTitle>최근 7일 매출</CardTitle>
          <WeekBars base={todayAmount} />
        </Card>

        <HomeList scenario={scenario} scope={scope} todayAmount={todayAmount} />

        <Section title="고객지원" padding="list">
          <RowList>
            <li>
              <ListRow icon={Megaphone24Regular} title="공지사항" chevron />
            </li>
            <li>
              <ListRow icon={QuestionCircle24Regular} title="자주 묻는 질문" chevron />
            </li>
            <li>
              <ListRow
                icon={Chat24Regular}
                title="카카오톡 상담"
                trailing={<Open24Regular className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
              />
            </li>
          </RowList>
        </Section>
      </PageContent>
    </>
  )
}

/** 최근 거래 3건. 범위가 여러 곳이면 가맹점 이름을 덧붙인다(데이터에 있는 이름을 그대로). */
function RecentTransactions({ scope }: ScreenProps & { todayAmount: number }) {
  const rows = [
    { time: '14:07', amount: 45_000 },
    { time: '13:52', amount: 12_500 },
    { time: '13:30', amount: 128_000 },
  ]
  return (
    <Section title="최근 거래" padding="list">
      <RowList>
        {rows.map((row, index) => {
          const merchant = scope.merchants[index % scope.merchants.length]
          return (
            <li key={row.time}>
              <ListRow
                icon={Receipt24Regular}
                title={`샘플 상품 ${String.fromCharCode(65 + index)}`}
                description={`${row.time} · 승인`}
                caption={scope.merchants.length > 1 ? merchant?.name : undefined}
                value={<Amount value={row.amount} />}
              />
            </li>
          )
        })}
      </RowList>
    </Section>
  )
}

/** 오늘 매출 상위 가맹점 3곳 + 거래 없는 가맹점 수. */
function TopMerchants({ scenario, scope, todayAmount }: ScreenProps & { todayAmount: number }) {
  return (
    <Section title="오늘 매출 상위 가맹점" padding="list">
      <RowList inset="none">
        {scope.merchants.slice(0, 3).map((merchant, index) => (
          <li key={merchant.mid}>
            <ListRow
              leading={
                <span className="inline-flex w-6 justify-center text-lg font-bold text-ink tabular-nums">
                  {index + 1}
                </span>
              }
              iconLabel={`${index + 1}위`}
              // 상호는 자르지 않고 여러 줄로 감는다(의미 있는 문구에 말줄임을 쓰지 않는 앱 규칙). 금액은 오른쪽 위에 맞춘다:
              // 행의 두 번째 칸(제목·금액 묶음)만 위 정렬. 큰 글씨에서는 공용 ListRow 컨테이너 쿼리가 금액을 이름 아래로 내린다.
              className="[&>span:nth-child(2)]:items-start"
              title={merchant.name}
              description={merchant.mid}
              value={<Amount value={Math.round(todayAmount / (6 + index * 3))} />}
              to={previewPath('list', scenario.id, { kind: 'sales', mid: merchant.mid })}
            />
          </li>
        ))}
        <li>
          <ListRow
            title="오늘 거래 없는 가맹점"
            value={`${Math.round(scope.merchants.length / 4).toLocaleString('ko-KR')}곳`}
            to={previewPath('transactions', scenario.id)}
          />
        </li>
      </RowList>
    </Section>
  )
}

function Tile({ label, sub, value }: { label: string; sub: string; value: number }) {
  return (
    <Card padding="none" className="flex min-w-0 flex-col gap-1 p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <Amount value={value} className="text-lg font-bold" />
      <p className="text-xs text-muted-foreground">{sub}</p>
    </Card>
  )
}

/** 라이브러리 없는 단순 막대. 스크린리더에는 요일별 금액 목록으로 읽힌다. */
function WeekBars({ base }: { base: number }) {
  return (
    <ul className="flex h-36 items-end gap-2" aria-label="최근 7일 매출">
      {WEEK.map((ratio, index) => {
        const isToday = index === WEEK.length - 1
        return (
          <li key={WEEK_LABELS[index]} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="sr-only">
              {WEEK_LABELS[index]}요일{isToday ? '(오늘)' : ''} <Amount value={Math.round(base * ratio)} />
            </span>
            <span
              aria-hidden
              className={isToday ? 'w-full rounded-t-lg bg-ink' : 'w-full rounded-t-lg bg-separator'}
              style={{ height: `${Math.round(ratio * 80)}%` }}
            />
            <span
              aria-hidden
              className={isToday ? 'text-xs font-bold text-foreground' : 'text-xs text-muted-foreground'}
            >
              {isToday ? '오늘' : WEEK_LABELS[index]}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
