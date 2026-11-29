import { useState } from 'react'
import { Check, Network, Store } from 'lucide-react'

import { Badge } from '@/shared/ui/badge'
import { Section } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { PageContent, PageHeader } from '@/shared/ui/page'
import { TextField } from '@/shared/ui/text-field'

import { dummyMerchants, previewPath, type Scenario } from '../scenarios'

/** 참고안(기존 앱에서 옴): 계층 이름표는 기존 앱과 같게: 총판(l1) / 대리점(l2) / 딜러(l3) / 그룹명(gid) / 가맹점(mid). */
const LEVELS = {
  agency: ['총판', '대리점', '딜러', '가맹점'],
  group: ['그룹명', '가맹점'],
  single: ['가맹점'],
} as const

/** 계층 탐색 첫 단계에 보일 더미 이름. */
const FIRST_STEP = {
  agency: ['테스트총판 A', '테스트총판 B'],
  group: ['테스트그룹 1', '테스트그룹 2'],
  single: [],
} as const

/**
 * 범위 선택: 검색이 먼저, 계층 탐색은 그 아래 보조. 계층 탐색은 2단계(서버 필터 필요)라 첫 단계와 "다음 단계" 자리만 그린다.
 */
export function ScopeScreen({ scenario }: { scenario: Scenario }) {
  const [keyword, setKeyword] = useState('')
  const merchants = dummyMerchants(scenario.merchantCount)
  const query = keyword.trim().toLowerCase()
  const found =
    query === ''
      ? []
      : merchants.filter((merchant) => merchant.name.includes(query) || merchant.mid.toLowerCase().includes(query))
  const levels = LEVELS[scenario.account]
  const firstLevel = levels[0]
  const nextLevel = levels[1]

  return (
    <>
      <PageHeader title="조회 범위" backTo={previewPath('transactions', scenario.id)} />
      <PageContent className="gap-8">
        <TextField
          label="가맹점 검색"
          type="search"
          placeholder="가맹점명 또는 MID"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />

        {query !== '' ? (
          found.length === 0 ? (
            <EmptyState title="찾는 가맹점이 없어요" description="가맹점명이나 MID를 다시 확인해 주세요." />
          ) : (
            <Section title={`검색 결과 ${found.length}곳`} padding="list">
              <RowList>
                {found.slice(0, 20).map((merchant) => (
                  <li key={merchant.mid}>
                    <ListRow
                      icon={Store}
                      title={merchant.name}
                      badge={<Badge>가맹점</Badge>}
                      description={merchant.mid}
                    />
                  </li>
                ))}
              </RowList>
            </Section>
          )
        ) : (
          <>
            <Section padding="list">
              <RowList>
                <li>
                  <ListRow
                    icon={Store}
                    title="전체 가맹점"
                    description={`${scenario.merchantCount}곳 합산`}
                    trailing={<Check className="size-5 shrink-0 text-foreground" aria-label="선택됨" />}
                  />
                </li>
              </RowList>
            </Section>
            {nextLevel && (
              <Section title={`계층으로 찾기 · ${levels.join(' › ')}`} action={<Badge>참고안</Badge>} padding="list">
                <RowList>
                  {FIRST_STEP[scenario.account].map((name) => (
                    <li key={name}>
                      <ListRow
                        icon={Network}
                        title={name}
                        badge={<Badge>{firstLevel}</Badge>}
                        description={`다음 단계: ${nextLevel} 고르기 (시안에서는 자리만)`}
                        chevron
                      />
                    </li>
                  ))}
                </RowList>
              </Section>
            )}
          </>
        )}
      </PageContent>
    </>
  )
}
