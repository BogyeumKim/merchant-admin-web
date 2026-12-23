import { useT } from '@/shared/i18n'
import { Card } from '@/shared/ui/card'
import { wrenchScrewdriverIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { findPageMenuItem, tabRootPath, type TabId } from '../model/catalog'

/** 아직 만들지 않은 메뉴 화면. 실제 화면이 생기면 라우터에서 그 화면으로 바꾼다. */
export function MenuPlaceholderPage({ tab, itemId }: { tab: TabId; itemId: string | undefined }) {
  const t = useT()
  const item = findPageMenuItem(tab, itemId)

  return (
    <Page>
      <PageHeader title={item ? t(item.titleKey) : t('error.notFound')} backTo={tabRootPath(tab)} />
      <PageContent>
        <Card padding="none">
          <EmptyState icon={wrenchScrewdriverIcon} title={item ? t('common.preparing') : t('error.notFound')} />
        </Card>
      </PageContent>
    </Page>
  )
}
