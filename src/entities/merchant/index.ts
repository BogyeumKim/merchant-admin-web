export {
  resolveFeatureStatus,
  type FeatureStatus,
  type MerchantFeature,
  type MerchantFeatureAccess,
  type MerchantFeatureFlags,
} from './model/feature-access'
export { useFeatureGate, type FeatureGateState } from './model/use-feature-gate'
export { MERCHANT_QUERY_KEYS } from './queries/query-keys'
export { useMerchantFeatureAccessData } from './queries/use-merchant-feature-access-data'
