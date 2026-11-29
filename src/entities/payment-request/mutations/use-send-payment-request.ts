import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { UseMutationCallback } from '@/shared/api'

import { sendPaymentRequest, type SendPaymentRequestInput, type SentPaymentRequest } from '../api/payment-request-api'
import { PAYMENT_REQUEST_QUERY_KEYS } from '../queries/query-keys'

/**
 * 결제 링크 보내기. 고객 성명·번호가 든 `variables`를 로그로 남기지 않는다(onError에서 입력을 다루지 않음).
 * 성공하면 그 채널의 발송 내역을 다시 받게 한다.
 *
 * 개인정보: TanStack Query는 끝난 mutation을 `variables`(성명·번호 원문)와 함께 MutationCache에 gcTime(기본 5분) 동안 둔다.
 * `gcTime: 0`으로 관찰자가 떨어지는 즉시 지우고, 부르는 쪽은 끝나면 `reset()`으로 관찰자 상태의 `variables`도 비운다.
 */
export function useSendPaymentRequest(callbacks?: UseMutationCallback<SentPaymentRequest>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SendPaymentRequestInput) => sendPaymentRequest(input),
    gcTime: 0,
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: async (data, input) => {
      await queryClient.invalidateQueries({ queryKey: PAYMENT_REQUEST_QUERY_KEYS.channel(input.channel) })
      callbacks?.onSuccess?.(data)
    },
    onError: (error) => callbacks?.onError?.(error),
    onSettled: () => callbacks?.onSettled?.(),
  })
}
