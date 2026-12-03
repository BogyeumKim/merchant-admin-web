import { createSeededRandom } from '@/shared/api'

import { buildMerchantDetail } from './merchant-detail-dummy'

/** 정산 계좌(누가 봐도 가짜). 앱 홈 더미("샘플은행 ••0000")·정산 더미의 입금 계좌와 같은 계좌다. */
const DUMMY_BANK_CODE = 'SAMPLE'
const DUMMY_ACCOUNT_LAST4 = '0000'

/** MID마다 같은 값이 나오게 하는 시드(새로고침해도 같은 가맹점은 같은 계좌·수수료). */
function seedOf(mid: string): number {
  let hash = 20261203
  for (const char of mid) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0
  return hash
}

/**
 * 정산 정보 더미. 가맹점은 상세 더미와 같은 목록에서 찾는다(없는 MID는 404).
 * 계좌번호는 처음부터 가린 모양으로만 만든다(원문 계좌번호를 만들지 않는다). 수수료율은 가맹점마다 다른 표본 값이다.
 */
export function buildSettlementInfo(mid: string) {
  const merchant = buildMerchantDetail(mid)
  const random = createSeededRandom(seedOf(merchant.merchantId))
  // 0.05% 단위 표본 값. 체크카드 < 신용카드, 해외카드가 가장 높게(일반적인 순서만 흉내 낸다).
  const step = (min: number, max: number) => random.int(min, max) * 0.05
  return {
    merchantId: merchant.merchantId,
    merchantName: merchant.merchantName,
    bankCode: DUMMY_BANK_CODE,
    accountNumberMasked: `***-****-${DUMMY_ACCOUNT_LAST4}`,
    // 정산 더미(입금 내역·달력)와 같은 D+1 영업일 주기. 가맹점마다 다르게 두면 내역의 매출일과 어긋난다.
    cycleDays: 1,
    fees: [
      { method: 'credit', ratePercent: step(30, 50) },
      { method: 'check', ratePercent: step(20, 30) },
      { method: 'easyPay', ratePercent: step(30, 50) },
      { method: 'overseas', ratePercent: step(60, 70) },
    ],
  }
}
