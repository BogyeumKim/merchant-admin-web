import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { UseMutationCallback } from '@/shared/api'

import { issueDocument, type IssueDocumentInput, type IssuedDocument } from '../api/document-api'
import { DOCUMENT_QUERY_KEYS } from '../queries/query-keys'

/** 서류 발급. 성공하면 최근 발급 목록을 다시 받게 한다(돌아갔을 때 방금 발급한 서류가 맨 위에 보이게). */
export function useIssueDocument(callbacks?: UseMutationCallback<IssuedDocument>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: IssueDocumentInput) => issueDocument(input),
    onMutate: () => callbacks?.onMutate?.(),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: DOCUMENT_QUERY_KEYS.recent })
      callbacks?.onSuccess?.(data)
    },
    onError: (error) => callbacks?.onError?.(error),
    onSettled: () => callbacks?.onSettled?.(),
  })
}
