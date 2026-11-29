import { ApiError } from '@/shared/api'
import { getDevScenario, type DevScenario } from '@/shared/config/dev-scenario'

import {
  FEATURE_KEYS,
  FEATURE_STATUSES,
  type FeatureKey,
  type FeatureStatus,
  type FeatureStatusCounts,
  type FeatureSummary,
  type MerchantStatus,
  type MyFeatures,
  type PaymentType,
} from '../model/feature-status'

import type { MerchantListPage, MerchantListParams } from './merchant-list-api'

/**
 * 가맹점 더미. 서버 API를 실제로 부르지 못하는 곳(개발 mock 브리지, 앱 밖)에서만 쓴다. 서버 연동이 끝나면 지운다.
 * 개발용 계정 시나리오(`?devScenario=`, shared/config/dev-scenario.ts)에 따라 가맹점 구성이 바뀐다.
 * 값은 모두 가짜다(상점명 "테스트상점 n호점", id "M-TEST-00n"). 레거시 플래그는 0이 "사용"이다.
 */
type DummyMerchant = {
  merchantId: string
  merchantName: string
  paymentType: PaymentType
  /** 0 정상, 그 밖 정지 */
  useFlg: number
  /** 0 사용(문자·카카오톡 공용) */
  smsFlg: number
  /** 0 사용 */
  keyinFlg: number
  gid?: string
}

const merchant = (n: number, paymentType: PaymentType, flags: Partial<DummyMerchant> = {}): DummyMerchant => ({
  merchantId: `M-TEST-00${n}`,
  merchantName: `테스트상점 ${n}호점`,
  paymentType,
  useFlg: 0,
  smsFlg: 0,
  keyinFlg: 0,
  ...flags,
})

const SCENARIO_MERCHANTS: Record<DevScenario, DummyMerchant[]> = {
  terminal: [merchant(1, 1)],
  kiosk: [merchant(1, 2)],
  keyin: [merchant(1, 3)],
  // 온라인: 카카오톡 사용, 키인은 꺼짐(흐리게 확인용).
  online: [merchant(1, 4, { keyinFlg: 1 })],
  // 간편결제: 현금영수증 자동 발행, 키인은 꺼짐.
  simple: [merchant(1, 6, { keyinFlg: 1 })],
  suspended: [merchant(1, 3, { useFlg: 1 })],
  // 여러 유형 섞인 그룹(1곳 정지): 문자 1곳, 카카오톡 0곳(미사용), 키인 1곳, 현금영수증 1곳, 취소 요청 3곳.
  group: [
    merchant(1, 1, { gid: 'G-TEST-01' }),
    merchant(2, 3, { gid: 'G-TEST-01' }),
    merchant(3, 4, { gid: 'G-TEST-01', smsFlg: 1, keyinFlg: 1 }),
    merchant(4, 6, { gid: 'G-TEST-01', keyinFlg: 1 }),
    merchant(5, 3, { gid: 'G-TEST-01', useFlg: 1 }),
  ],
}

const scenarioMerchants = () => SCENARIO_MERCHANTS[getDevScenario()]

/** 다른 더미(거래 등)가 같은 가맹점 구성을 쓰도록 연다. 서버 연동 뒤 함께 지운다. */
export const getDummyMerchants = (): { id: string; name: string }[] =>
  scenarioMerchants().map((item) => ({ id: item.merchantId, name: item.merchantName }))

const merchantStatus = (item: DummyMerchant): MerchantStatus => (item.useFlg === 0 ? 'active' : 'suspended')

/**
 * 서버 규칙 재현. 판단 순서: notApplicable(정지여도 우선) → suspended → unavailable → available.
 * 문자는 유형 3, 카카오톡은 유형 4(둘 다 sms_flg), 키인은 1·2를 뺀 유형(keyin_flg), 현금영수증은 6만,
 * 취소 요청은 3·4·6(플래그 없음, 1·2와 미정의 유형은 notApplicable).
 */
function featureStatuses(item: DummyMerchant): Record<FeatureKey, FeatureStatus> {
  const type = item.paymentType
  const applies: Record<FeatureKey, boolean> = {
    smsRequest: type === 3,
    kakaoRequest: type === 4,
    keyinRequest: type !== 1 && type !== 2,
    cashReceipt: type === 6,
    cancelRequest: type === 3 || type === 4 || type === 6,
  }
  const flagOn: Record<FeatureKey, boolean> = {
    smsRequest: item.smsFlg === 0,
    kakaoRequest: item.smsFlg === 0,
    keyinRequest: item.keyinFlg === 0,
    cashReceipt: true,
    cancelRequest: true,
  }
  const status = (key: FeatureKey): FeatureStatus => {
    if (!applies[key]) return 'notApplicable'
    if (item.useFlg !== 0) return 'suspended'
    return flagOn[key] ? 'available' : 'unavailable'
  }
  return Object.fromEntries(FEATURE_KEYS.map((key) => [key, status(key)])) as Record<FeatureKey, FeatureStatus>
}

const forbidden = () => new ApiError({ status: 403, code: 'FORBIDDEN' })

/** MID 계정 전용 API. 그룹 시나리오에서는 서버처럼 403. */
export function buildMyFeatures(): MyFeatures {
  const merchants = scenarioMerchants()
  const [only] = merchants
  if (merchants.length !== 1 || !only) throw forbidden()
  return {
    merchantId: only.merchantId,
    merchantName: only.merchantName,
    status: merchantStatus(only),
    paymentType: only.paymentType,
    features: featureStatuses(only),
  }
}

/** 그룹 계정 전용 API. 단일 가맹점 시나리오에서는 서버처럼 403. */
export function buildFeatureSummary(): FeatureSummary {
  const merchants = scenarioMerchants()
  if (merchants.length === 1) throw forbidden()
  const statuses = merchants.map(featureStatuses)
  const counts = (key: FeatureKey): FeatureStatusCounts =>
    Object.fromEntries(
      FEATURE_STATUSES.map((status) => [status, statuses.filter((entry) => entry[key] === status).length]),
    ) as FeatureStatusCounts
  return {
    totalCount: merchants.length,
    activeCount: merchants.filter((item) => item.useFlg === 0).length,
    features: Object.fromEntries(FEATURE_KEYS.map((key) => [key, counts(key)])) as FeatureSummary['features'],
  }
}

/** `GET /api/merchants` 더미: 페이지 번호 방식. */
export function buildMerchantPage(params: MerchantListParams): MerchantListPage {
  const keyword = params.keyword?.trim()
  const rows = scenarioMerchants()
    .map((item) => ({
      merchantId: item.merchantId,
      merchantName: item.merchantName,
      status: merchantStatus(item),
      paymentType: item.paymentType,
      gid: item.gid,
      features: featureStatuses(item),
    }))
    .filter(
      (row) =>
        (!keyword || row.merchantName.includes(keyword) || row.merchantId.includes(keyword)) &&
        (params.status === undefined || row.status === params.status) &&
        (params.feature === undefined || row.features[params.feature.key] === params.feature.state),
    )
  const start = params.page * params.size
  return {
    items: rows.slice(start, start + params.size),
    page: params.page,
    size: params.size,
    totalCount: rows.length,
  }
}
