import type { TransactionMemo } from './transaction-memo-api'

/**
 * 거래 메모 더미 저장소. 메모리(모듈 변수)에만 두므로 새로고침하면 사라진다(localStorage 등 저장소에 쓰지 않는다).
 * 서버가 생기면 이 파일을 지운다.
 */
const memos = new Map<string, string>()

export const buildTransactionMemo = (transactionId: string): TransactionMemo => ({
  transactionId,
  memo: memos.get(transactionId) ?? '',
})

export function saveDummyTransactionMemo({ transactionId, memo }: TransactionMemo): TransactionMemo {
  const trimmed = memo.trim()
  if (trimmed === '') memos.delete(transactionId)
  else memos.set(transactionId, trimmed)
  return buildTransactionMemo(transactionId)
}
