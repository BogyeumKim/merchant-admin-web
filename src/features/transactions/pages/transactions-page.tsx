import { TabMenuList } from '@/entities/menu'
import { useT } from '@/shared/i18n'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/** 거래 탭 루트: 메뉴 목록. */
export function TransactionsPage() {
  const t = useT()
  return (
    <Page>
      <PageHeader title={t('tab.transactions')} />
      <PageContent>
        <TabMenuList tab="transactions" />
      </PageContent>
    </Page>
  )
}
