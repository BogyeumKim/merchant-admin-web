import { useState } from 'react'
import { CircleHelp, ExternalLink, LogOut, Megaphone, MessageCircle, ScrollText, Settings, Store } from 'lucide-react'

import { Section } from '@/shared/ui/card'
import { ListRow, RowList } from '@/shared/ui/list-row'
import { Notice } from '@/shared/ui/notice'
import { PageContent, PageHeader } from '@/shared/ui/page'

import { previewPath, type Scenario } from '../scenarios'
import type { ScopeData } from '../scope'

/**
 * 전체메뉴 시안: 지금 메뉴에 "가맹점 정보"(맨 위 묶음)와 고객지원의 "카카오톡 상담"(외부 링크)을 더한 모습.
 * 다른 행은 지금 화면과 같은 자리만 보여 준다(누르면 아무것도 하지 않음).
 */
export function MenuScreen({ scenario, scope }: { scenario: Scenario; scope: ScopeData }) {
  const [kakaoTried, setKakaoTried] = useState(false)

  return (
    <>
      <PageHeader title="전체" />
      <PageContent className="gap-8">
        <Section title="가맹점" padding="list">
          <RowList>
            <li>
              <ListRow
                icon={Store}
                title="가맹점 정보"
                description={scope.merchants.length > 1 ? `${scope.merchants.length}곳` : scope.merchants[0]?.name}
                to={previewPath('merchant', scenario.id)}
              />
            </li>
          </RowList>
        </Section>

        <Section title="고객지원" padding="list">
          <RowList>
            <li>
              <ListRow icon={Megaphone} title="공지사항" chevron />
            </li>
            <li>
              <ListRow icon={CircleHelp} title="자주 묻는 질문" chevron />
            </li>
            <li>
              <ListRow icon={ScrollText} title="약관 및 정책" chevron />
            </li>
            <li>
              <ListRow
                icon={MessageCircle}
                title="카카오톡 상담"
                aria-label="카카오톡 상담, 외부 링크"
                trailing={<ExternalLink className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
                onClick={() => setKakaoTried(true)}
              />
            </li>
          </RowList>
        </Section>
        {kakaoTried && (
          <Notice role="status" title="시안이라 열지 않아요">
            실제 화면에서는 카카오톡 채널을 밖에서 열어요(여는 방식은 앱과 합의 예정).
          </Notice>
        )}

        <Section title="계정" padding="list">
          <RowList>
            <li>
              <ListRow icon={Settings} title="설정" chevron />
            </li>
            <li>
              <ListRow icon={LogOut} title="로그아웃" />
            </li>
          </RowList>
        </Section>
      </PageContent>
    </>
  )
}
