import { useT } from '@/shared/i18n'

import { MerchantScopedDetailPage, MerchantScopedPage } from '../ui/merchant-scoped-page'
import { SettlementInfoContent, SettlementInfoSkeleton } from '../ui/settlement-info-content'

const BASE_PATH = '/menu/settlement-account'

/**
 * `/menu/settlement-account`: 정산 계좌·주기·수수료율(보기 전용). 계좌·수수료는 가맹점마다 다르므로 가맹점 정보와 같은 틀
 * (1곳이면 바로, 여러 곳이면 목록 → `/menu/settlement-account/:mid`)을 쓴다.
 */
export function SettlementAccountPage() {
  const t = useT()
  return (
    <MerchantScopedPage
      title={t('menu.settlementAccount')}
      basePath={BASE_PATH}
      Detail={SettlementInfoContent}
      DetailSkeleton={SettlementInfoSkeleton}
    />
  )
}

/** `/menu/settlement-account/:mid` (가맹점 정보 상세의 "정산 계좌·수수료" 행도 이 주소로 온다). */
export function SettlementAccountDetailPage() {
  const t = useT()
  return (
    <MerchantScopedDetailPage title={t('menu.settlementAccount')} basePath={BASE_PATH} Detail={SettlementInfoContent} />
  )
}
