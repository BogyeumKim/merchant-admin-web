import type { ReactNode } from 'react'
import { ArrowDown24Regular } from '@fluentui/react-icons/headless/svg/arrow-down'
import { Link } from 'react-router'

import { Badge } from '@/shared/ui/badge'
import { Card, CardTitle, Section } from '@/shared/ui/card'
import { PageContent, PageHeader } from '@/shared/ui/page'

import { LEVEL_LABELS, SCENARIOS, previewPath, type PreviewFeature } from '../scenarios'
import { EMPTY_PATH, resolveScope, scopedFeature } from '../scope'

const FEATURE_SHORT: Record<PreviewFeature, string> = {
  smsRequest: '문자',
  kakaoRequest: '카카오',
  keyinRequest: '카드번호',
  cashReceipt: '현금영수증',
  cancelRequest: '취소 요청',
}

/** 화면에 남은 규칙. 화면 코드에는 이 규칙만 있고 계정 종류 분기는 없다. */
const RULES: { rule: string; where: string }[] = [
  {
    rule: '목록 조건은 [필터] 버튼 하나와 요약 한 줄. 요약에는 기본값이 아닌 조건만 쓴다(기간은 늘)',
    where: '목록 화면 요약 줄 → 필터 시트(가맹점·기간·상태·결제수단·금액, [초기화] [적용])',
  },
  {
    rule: '가맹점이 2곳 이상이면 필터 시트에 "가맹점" 행이 생긴다(selectable). 범위 값은 모든 목록이 함께 쓴다',
    where: '필터 시트 맨 위 → 같은 시트 안 가맹점 고르기 단계',
  },
  {
    rule: '메뉴 리스트는 데이터를 조회하지 않고 기능 상태(배지·자물쇠·화살표·이유 시트)만 그린다',
    where: '거래 탭·전체메뉴 리스트(행 숫자·"N곳" 없음)',
  },
  { rule: '홈은 늘 계정 전체. 상단 바 제목 자리에 범위 이름(정적)', where: '홈' },
  { rule: '쓸 수 있는 가맹점이 1곳이면 고르기를 건너뛴다', where: '결제 요청, 가맹점 정보' },
  {
    rule: '가맹점 고르기는 서버 검색(50개씩 커서, 검색어 300ms 디바운스, 이전 요청 취소)과 무한 스크롤. 가맹점 수는 그 화면이 받은 응답으로만',
    where: '결제 요청 가맹점 고르기, 필터 시트 가맹점 단계',
  },
  { rule: '홈 아래 목록은 서버가 주는 kind로 고른다', where: '홈(최근 거래 / 매출 상위 가맹점)' },
  {
    rule: '시트는 shadcn 기본 Sheet(side="bottom")를 사용처 className으로 맞춘다(흰 바탕, 위 모서리 28, 최대 640px). 헤더의 [닫기](44px)·바깥 탭·뒤로가기로 닫고, 시트를 겹쳐 열지 않는다',
    where: '필터 시트, 막힌 행 시트',
  },
]

/** 앱을 따로 만들 경우와 비교. 판단 없이 사실만. 레퍼런스는 docs/references.md 16절. */
const COMPARISON: { item: string; unified: string; separate: string }[] = [
  {
    item: '유지보수',
    unified: '코드베이스 하나. 계정 차이는 서버가 주는 범위 데이터(levels, 가맹점 수, 기능별 수)로만 생긴다.',
    separate: '코드베이스 둘. 거래·정산처럼 같은 화면을 고칠 때 두 곳을 함께 고쳐야 한다.',
  },
  {
    item: '배포',
    unified: '스토어 앱 1개, 심사·버전 관리 1벌. WebView 화면은 웹 배포 한 번으로 반영된다.',
    separate: '스토어 앱 2개(번들 ID 2개), 심사·버전 관리 2벌. 강제 업데이트 기준도 따로 둔다.',
  },
  {
    item: '로그인',
    unified: '로그인 화면 하나. 로그인 뒤 토큰의 계정 유형에 맞는 범위를 서버가 준다.',
    separate: '사용자가 설치할 앱을 먼저 골라야 한다. 다른 앱으로 로그인한 계정을 안내하는 흐름이 필요하다.',
  },
  {
    item: '공통 기능 중복',
    unified: '거래내역·정산·공지·FAQ·설정·알림을 한 번만 만든다.',
    separate: '공통 기능을 양쪽에 두거나 공용 패키지로 떼어 내야 한다.',
  },
  {
    item: '레퍼런스 사례',
    unified: 'Toast·Square·Shopify·Stripe·Adyen: 한 앱(관리자)에서 매장·계정 전환기 또는 범위 필터로 처리.',
    separate: 'KG이니시스: 가맹점 관리자 앱과 영업관리자 앱을 분리(하위 가맹점 화면 구성은 확인하지 못함).',
  },
]

/** `/preview/structure`: 통합 구조 설명(계정 → 범위 데이터 → 같은 컴포넌트). 개발 서버 전용. */
export function PreviewStructurePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col">
      <PageHeader title="통합 구조" backTo="/preview" />
      <PageContent className="gap-8">
        <p className="px-1 text-base">
          모든 계정을 “가맹점 범위” 하나로 봐요. 가맹점 1곳 계정은 범위가 1곳일 뿐이라, 화면은 계정 종류를 몰라도 같은
          컴포넌트로 그려져요.
        </p>

        <Section title="흐름" padding="default">
          <ol className="flex flex-col items-stretch gap-2">
            <FlowBox step="1" title="계정">
              가맹점 1곳 계정(userType 1)과 여러 곳 계정(0·2~9). 화면은 이 값을 보지 않아요.
            </FlowBox>
            <Arrow />
            <FlowBox step="2" title="서버가 주는 범위 데이터">
              <code className="text-sm">{'scope = { levels, merchantCount, selected }'}</code>
              <br />+ 기능별 쓸 수 있는 가맹점 수, 홈 목록 종류(list.kind)
            </FlowBox>
            <Arrow />
            <FlowBox step="3" title="같은 컴포넌트">
              목록 요약 줄 + 필터 시트 · 가맹점 고르기 단계 · 거래 탭 행 · 결제 요청 흐름 · 홈 · 가맹점 정보
            </FlowBox>
          </ol>
        </Section>

        <Section title="화면에 남은 규칙(데이터 규칙만)" padding="list">
          <ul className="flex flex-col divide-y divide-separator">
            {RULES.map(({ rule, where }) => (
              <li key={rule} className="flex flex-col gap-0.5 px-6 py-3">
                <span className="text-base font-medium">{rule}</span>
                <span className="text-sm text-muted-foreground">{where}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          title="시나리오별 범위 값"
          action={
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Badge>참고안</Badge> 단계 이름
            </span>
          }
          padding="none"
        >
          {/* 표는 카드 안에서만 가로로 넘긴다(페이지 가로 스크롤 없음). */}
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="시나리오별 범위 값 표">
            <table className="w-full min-w-[40rem] text-left text-sm tabular-nums">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <Th>시나리오</Th>
                  <Th>userType</Th>
                  <Th>levels</Th>
                  <Th>가맹점 수</Th>
                  <Th>고르기</Th>
                  <Th>홈 목록</Th>
                  <Th>기능별 쓸 수 있는 곳</Th>
                </tr>
              </thead>
              <tbody>
                {SCENARIOS.map((scenario) => (
                  <tr key={scenario.id} className="border-b border-border align-top last:border-0">
                    <Td>
                      <Link
                        to={previewPath('transactions', scenario.id)}
                        className="font-semibold text-action-text underline-offset-4 hover:underline"
                      >
                        {scenario.label}
                      </Link>
                    </Td>
                    <Td>{scenario.userType}</Td>
                    <Td>{scenario.levels.map((level) => `${level}(${LEVEL_LABELS[level]})`).join(' › ')}</Td>
                    <Td>{scenario.merchantCount}</Td>
                    <Td>{scenario.merchantCount > 1 ? '예' : '아니요'}</Td>
                    <Td>{scenario.home.list}</Td>
                    <Td>
                      {(Object.keys(FEATURE_SHORT) as PreviewFeature[])
                        .map(
                          (feature) =>
                            `${FEATURE_SHORT[feature]} ${scopedFeature(scenario, resolveScope(scenario, EMPTY_PATH), feature).count}`,
                        )
                        .join(' · ')}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Card>
          <CardTitle>앱을 따로 만들 경우와 비교</CardTitle>
          <dl className="flex flex-col gap-4">
            {COMPARISON.map(({ item, unified, separate }) => (
              <div key={item} className="flex flex-col gap-2">
                <dt className="text-base font-semibold">{item}</dt>
                <dd className="flex flex-col gap-1 text-sm">
                  <p>
                    <span className="font-semibold">통합(한 앱): </span>
                    {unified}
                  </p>
                  <p>
                    <span className="font-semibold">따로 만들 때: </span>
                    {separate}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted-foreground">
            출처: docs/references.md 16절(Toast·Square·Stripe·Shopify·Adyen 도움말, KG이니시스 앱 스토어 페이지).
          </p>
        </Card>
      </PageContent>
    </main>
  )
}

function FlowBox({ step, title, children }: { step: string; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3 rounded-lg border border-border p-4">
      <span
        aria-hidden
        className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-card"
      >
        {step}
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-base font-semibold">{title}</p>
        <div className="text-sm text-muted-foreground">{children}</div>
      </div>
    </li>
  )
}

function Arrow() {
  return (
    <li aria-hidden className="flex justify-center">
      <ArrowDown24Regular className="size-5 text-muted-foreground" />
    </li>
  )
}

const Th = ({ children }: { children: ReactNode }) => (
  <th className="px-4 py-3 font-medium whitespace-nowrap">{children}</th>
)
const Td = ({ children }: { children: ReactNode }) => <td className="px-4 py-3">{children}</td>
