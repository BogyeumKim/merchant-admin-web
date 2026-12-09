import { ApiError, paginateDummy, type CursorPageParams } from '@/shared/api'

import { findScenario } from '../scenarios'
import { merchantFeatureStatus, merchantsUnder } from '../scope'

import type { PreviewMerchantFilters } from './preview-merchant-api'

/** MID처럼 보이는 검색어(영문으로 시작하는 영문·숫자). 이때는 MID 앞부분 일치, 아니면 상호 부분 일치. */
const MID_LIKE = /^[a-z][a-z0-9]*$/i

/** 일부러 실패시킨 횟수(조건별). 자동 재시도(최대 2번)까지 실패하고, 사용자가 [다시 시도]를 누르면 성공한다. */
const failures = new Map<string, number>()
const FAILS_BEFORE_SUCCESS = 3

/** 서버 흉내: 범위 → 기능 상태(available) → 검색어 순으로 거른 뒤 커서로 자른다. 정렬은 가맹점 번호 순. */
export function buildPreviewMerchantPage(filters: PreviewMerchantFilters, page: CursorPageParams) {
  const failing = filters.fail === 'first' ? page.cursor === null : filters.fail === 'next' && page.cursor !== null
  if (failing) {
    const key = JSON.stringify([filters, page.cursor])
    const count = failures.get(key) ?? 0
    if (count < FAILS_BEFORE_SUCCESS) {
      failures.set(key, count + 1)
      throw new ApiError({ status: 0, code: 'NETWORK_ERROR' })
    }
  }

  const scenario = findScenario(filters.scenarioId)
  const keyword = filters.keyword.trim()
  const byMid = MID_LIKE.test(keyword)
  const { feature } = filters
  const rows = merchantsUnder(scenario, filters.nodes).filter(
    (merchant) =>
      (feature === undefined || merchantFeatureStatus(merchant, feature) === 'available') &&
      (keyword === '' ||
        (byMid ? merchant.mid.toUpperCase().startsWith(keyword.toUpperCase()) : merchant.name.includes(keyword))),
  )
  const { items, nextCursor } = paginateDummy(rows, page)
  return {
    items: items.map(({ mid, name, paymentType }) => ({ mid, name, paymentType })),
    nextCursor,
    totalCount: rows.length,
  }
}
