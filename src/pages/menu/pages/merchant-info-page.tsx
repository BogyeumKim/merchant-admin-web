import { useT } from '@/shared/i18n'

import { MerchantDetailContent, MerchantDetailSkeleton } from '../ui/merchant-detail-content'
import { MerchantScopedDetailPage, MerchantScopedPage } from '../ui/merchant-scoped-page'

/** 앱 홈 "내 가맹점" 카드가 `nav.open`으로 이 경로를 연다. 바꾸면 앱도 고쳐야 한다. */
const BASE_PATH = '/menu/merchant-info'

/** `/menu/merchant-info`: 1곳이면 바로 상세, 여러 곳이면 가맹점 목록 → `/menu/merchant-info/:mid`. */
export function MerchantInfoPage() {
  const t = useT()
  return (
    <MerchantScopedPage
      title={t('menu.merchantInfo')}
      basePath={BASE_PATH}
      Detail={MerchantDetailContent}
      DetailSkeleton={MerchantDetailSkeleton}
    />
  )
}

/** `/menu/merchant-info/:mid` */
export function MerchantInfoDetailPage() {
  const t = useT()
  return <MerchantScopedDetailPage title={t('menu.merchantInfo')} basePath={BASE_PATH} Detail={MerchantDetailContent} />
}
