import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { UseMutationCallback } from '@/shared/api'

import { saveTransactionMemo, type TransactionMemo } from '../api/transaction-memo-api'
import { TRANSACTION_QUERY_KEYS } from '../queries/query-keys'

/**
 * 거래 메모 저장. 성공하면 응답으로 그 거래의 메모 캐시를 바로 바꾼다(다시 받지 않음).
 * 메모 원문(`variables`)은 로그·오류 보고에 넘기지 않고, 끝난 mutation이 캐시에 남지 않게 `gcTime: 0`.
 */
export function useSaveTransactionMemo(callbacks?: UseMutationCallback<TransactionMemo>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: TransactionMemo) => saveTransactionMemo(input),
    gcTime: 0,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: (data) => {
      queryClient.setQueryData(TRANSACTION_QUERY_KEYS.memo(data.transactionId), data)
      callbacks?.onSuccess?.(data)
    },
    onError: (error) => callbacks?.onError?.(error),
    onSettled: () => callbacks?.onSettled?.(),
  })
}
