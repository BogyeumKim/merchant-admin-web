import { TabMenuList } from '@/entities/menu'
import { useT } from '@/shared/i18n'
import { CardGrid } from '@/shared/ui/card'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { RecentTransactions } from '../ui/recent-transactions'
import { SalesHero } from '../ui/sales-hero'

/**
 * 거래 탭 첫 화면: 대표 카드(이번 달 매출 + 최근 7일) → 메뉴 묶음(조회 / 결제 받기) → 최근 거래. 펼친 폴더블은 [메뉴 | 최근 거래] 두 칸.
 * 대표 카드와 최근 거래는 메뉴와 따로 조회한다(실패해도 메뉴는 그대로). 범위는 목록 화면의 필터 시트에서 고르고 이 화면은 늘 계정 전체다.
 * 가맹점 기능이 꺼진 메뉴는 배지 + 이유 시트로, 계정이 쓸 수 없는 메뉴는 빼고 보여 준다(`TabMenuList`).
 */
export function TransactionsPage() {
  const t = useT()

  return (
    <Page>
      <PageHeader title={t('tab.transactions')} />
      <PageContent>
        <SalesHero />
        <CardGrid>
          <TabMenuList tab="transactions" />
          <RecentTransactions />
        </CardGrid>
      </PageContent>
    </Page>
  )
}
