import { useParams } from 'react-router'

import { useMerchantScope } from '@/entities/merchant'
import { useT } from '@/shared/i18n'
import { Page, PageContent, PageHeader } from '@/shared/ui/page'

import { MerchantDetailContent } from '../ui/merchant-detail-content'

/**
 * `/menu/merchant-info/:mid`: 여러 곳 범위의 목록에서 고른 가맹점 상세. 하위 화면이라 범위 표시줄은 두지 않는다.
 * 1곳 범위에서 이 주소로 바로 들어오면 목록이 없으므로 뒤로 가기는 전체메뉴로 보낸다.
 */
export function MerchantInfoDetailPage() {
  const t = useT()
  const { mid = '' } = useParams()
  const { scope } = useMerchantScope()

  return (
    <Page>
      <PageHeader
        title={t('menu.merchantInfo')}
        backTo={scope?.selectable === false ? '/menu' : '/menu/merchant-info'}
      />
      <PageContent>
        <MerchantDetailContent mid={mid} />
      </PageContent>
    </Page>
  )
}
