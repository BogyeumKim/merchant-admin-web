import { TabMenuList } from '@/entities/menu'
import { useT } from '@/shared/i18n'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

/** 정산 탭 루트: 메뉴 목록. */
export function SettlementPage() {
  const t = useT()
  return (
    <Page>
      <PageHeader title={t('tab.settlement')} />
      <PageContent>
        <TabMenuList tab="settlement" />
      </PageContent>
    </Page>
  )
}
