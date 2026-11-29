import type { MerchantListFilters, MerchantListItem } from '../api/merchant-list-api'

import type { FeatureKey } from './feature-status'

/**
 * 가맹점 검색 필터를 만드는 한 곳. 결제 요청 화면이 "쓸 수 있는 가맹점 수"를 물을 때도 이 함수로 같은 쿼리 키를 만들어
 * `MerchantSearch`의 첫 페이지 캐시를 함께 쓴다(같은 요청을 두 번 보내지 않게).
 */
export const merchantSearchFilters = (feature: FeatureKey | undefined, keyword = ''): MerchantListFilters =>
  feature ? { keyword, feature, featureState: 'available' } : { keyword }

/** 화면에 보일 상호. 서버가 상호를 비워 보내면 MID로 대신한다. */
export const merchantDisplayName = (merchant: Pick<MerchantListItem, 'merchantId' | 'merchantName'>): string =>
  merchant.merchantName ?? merchant.merchantId
