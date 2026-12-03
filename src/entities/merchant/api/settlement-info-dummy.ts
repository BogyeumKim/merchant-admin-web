import { createSeededRandom } from '@/shared/api'

import { buildMerchantDetail } from './merchant-detail-dummy'

/** 누가 봐도 가짜인 은행 이름. */
const BANKS = ['테스트은행', '예시은행', '샘플은행'] as const

/** MID마다 같은 값이 나오게 하는 시드(새로고침해도 같은 가맹점은 같은 계좌·수수료). */
function seedOf(mid: string): number {
  let hash = 20261203
  for (const char of mid) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0
  return hash
}

/**
 * 정산 정보 더미. 가맹점은 상세 더미와 같은 목록에서 찾는다(없는 MID는 404).
 * 계좌번호는 처음부터 가린 모양으로만 만든다(원문 계좌번호를 만들지 않는다). 수수료율은 표본 값이다.
 */
export function buildSettlementInfo(mid: string) {
  const merchant = buildMerchantDetail(mid)
  const random = createSeededRandom(seedOf(merchant.merchantId))
  const last4 = String(random.int(0, 9999)).padStart(4, '0')
  // 0.05% 단위 표본 값. 체크카드 < 신용카드, 해외카드가 가장 높게(일반적인 순서만 흉내 낸다).
  const step = (min: number, max: number) => random.int(min, max) * 0.05
  return {
    merchantId: merchant.merchantId,
    bankName: random.pick(BANKS),
    accountNumberMasked: `***-****-${last4}`,
    cycleDays: random.int(1, 2),
    fees: [
      { method: 'credit', ratePercent: step(30, 50) },
      { method: 'check', ratePercent: step(20, 30) },
      { method: 'easyPay', ratePercent: step(30, 50) },
      { method: 'overseas', ratePercent: step(60, 70) },
    ],
  }
}
