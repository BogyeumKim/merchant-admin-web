import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { UseMutationCallback } from '@/shared/api'

import { sendPaymentRequest, type SendPaymentRequestInput, type SentPaymentRequest } from '../api/payment-request-api'
import { PAYMENT_REQUEST_QUERY_KEYS } from '../queries/query-keys'

/**
 * 결제 링크 보내기. 고객 성명·번호가 든 `variables`를 로그로 남기지 않는다(onError에서 입력을 다루지 않음).
 * 성공하면 그 채널의 발송 내역을 다시 받게 한다.
 */
export function useSendPaymentRequest(callbacks?: UseMutationCallback<SentPaymentRequest>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SendPaymentRequestInput) => sendPaymentRequest(input),
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: async (data, input) => {
      await queryClient.invalidateQueries({ queryKey: PAYMENT_REQUEST_QUERY_KEYS.channel(input.channel) })
      callbacks?.onSuccess?.(data)
    },
    onError: (error) => callbacks?.onError?.(error),
    onSettled: () => callbacks?.onSettled?.(),
  })
}
