import { TabMenuList } from '@/entities/menu'
import { MerchantScopeBar, useAccountFeaturesData } from '@/entities/merchant'
import { useListFilters } from '@/entities/transaction'
import { useT } from '@/shared/i18n'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { RecentTransactionsCard } from '../ui/recent-transactions-card'
import { TodaySummaryCard } from '../ui/today-summary-card'

const NO_FIELDS = {}

/**
 * 거래 탭 첫 화면(대시보드형, references 15-5). 거래내역이 주인 화면이라 메뉴 목록 대신 카드로 먼저 보인다.
 * 순서: (그룹 계정) 범위 표시줄 → 오늘 거래 → 최근 거래 5건 → 메뉴 묶음(실패·취소 요청 → 거래 요청 → 현금영수증).
 * 메뉴 묶음은 계정 기능 상태로 숨김·흐림이 정해진다. 단말기 가맹점이면 거래 요청·현금영수증 묶음이 사라져
 * 자연스럽게 "거래내역 화면"이 된다.
 * 범위(가맹점)는 거래 목록과 같은 URL 쿼리 `merchant`에 둔다(목록 화면으로 넘어가도 같은 값).
 */
export function TransactionsPage() {
  const t = useT()
  const { data: account } = useAccountFeaturesData()
  const { merchantId, update } = useListFilters(NO_FIELDS)
  const isGroup = account?.kind === 'group'

  return (
    <Page>
      <PageHeader title={t('tab.transactions')} />
      <PageContent className="gap-8">
        <div className="flex flex-col gap-2">
          {isGroup && (
            <MerchantScopeBar
              value={merchantId}
              onChange={(next) => update({ merchantId: next ?? null })}
              merchantCount={account.merchantCount}
            />
          )}
          <TodaySummaryCard merchantId={merchantId} />
        </div>
        <RecentTransactionsCard merchantId={merchantId} showMerchant={isGroup && merchantId === undefined} />
        <TabMenuList tab="transactions" />
      </PageContent>
    </Page>
  )
}
