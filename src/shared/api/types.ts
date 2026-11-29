import type { ApiError } from './errors'

/** onebite-log 패턴: 화면 동작(토스트·이동)은 UI가 콜백으로 넘기고, mutation 훅은 캐시만 다룬다. */
export type UseMutationCallback<TData = void> = {
  onMutate?: () => void
  onSuccess?: (data: TData) => void
  onError?: (error: ApiError) => void
  onSettled?: () => void
}
