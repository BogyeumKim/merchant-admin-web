import { createSeededRandom, dummyNowMs, dummySeed } from '@/shared/api'
import { todayKey } from '@/shared/lib/date'

import { PAYMENT_METHODS } from '../model/codes'

import type { TransactionReceipt } from './transaction-receipt-api'

/** 누가 봐도 가짜인 사업자 정보. 실제 번호 체계와 겹치지 않게 앞자리를 000으로 둔다. */
const FAKE_BUSINESS_NUMBER = '000-00-*****'
const FAKE_REPRESENTATIVE = '테*트'
const SEED = 20261220
const DAY_MS = 86_400_000

/**
 * 영수증 더미(서버 영수증 API 계약 전). 거래내역은 서버 거래 id를 쓰므로 더미 거래 목록에서 찾지 않고 id로 시드를 정해 만든다:
 * 같은 id면 늘 같은 영수증이고, 어떤 서버 거래에서 들어와도 화면이 열린다. 값은 서버 거래와 맞지 않는 가짜다.
 */
export function buildTransactionReceipt(id: string): TransactionReceipt {
  const random = createSeededRandom(dummySeed(SEED, id))
  const method = random.pick(PAYMENT_METHODS)
  const amount = random.int(10, 3000) * 100
  const supplyAmount = Math.round(amount / 1.1)
  return {
    transactionId: id,
    merchantName: '테스트 가맹점 1호점',
    maskedBusinessNumber: FAKE_BUSINESS_NUMBER,
    maskedRepresentative: FAKE_REPRESENTATIVE,
    approvedAt: new Date(dummyNowMs(todayKey()) - random.int(0, 30) * DAY_MS).toISOString(),
    approvalNumber: String(random.int(10_000_000, 99_999_999)),
    method,
    issuer: method === 'easyPay' ? '샘플페이 A' : '샘플카드 A',
    maskedCardNumber: method === 'easyPay' ? null : `9999-${random.int(10, 99)}**-****-${random.int(1000, 9999)}`,
    installmentMonths: 0,
    supplyAmount,
    vatAmount: amount - supplyAmount,
    amount,
    status: 'completed',
  }
}
