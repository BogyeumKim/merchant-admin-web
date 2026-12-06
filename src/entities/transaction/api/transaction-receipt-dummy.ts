import type { TransactionReceipt } from './transaction-receipt-api'
import { buildTransaction } from './transaction-dummy'

/** 누가 봐도 가짜인 사업자 정보. 실제 번호 체계와 겹치지 않게 앞자리를 000으로 둔다. */
const FAKE_BUSINESS_NUMBER = '000-00-*****'
const FAKE_REPRESENTATIVE = '테*트'

/** 거래 더미(같은 id)에서 영수증을 만든다. 거래가 없으면 거래 더미와 같은 404. */
export function buildTransactionReceipt(id: string): TransactionReceipt {
  const tx = buildTransaction(id)
  return {
    transactionId: tx.id,
    merchantName: tx.merchantName,
    maskedBusinessNumber: FAKE_BUSINESS_NUMBER,
    maskedRepresentative: FAKE_REPRESENTATIVE,
    approvedAt: tx.approvedAt,
    approvalNumber: tx.approvalNumber,
    method: tx.method,
    issuer: tx.issuer,
    maskedCardNumber: tx.maskedCardNumber,
    installmentMonths: tx.installmentMonths,
    supplyAmount: tx.supplyAmount,
    vatAmount: tx.vatAmount,
    amount: tx.amount,
    status: tx.status,
  }
}
