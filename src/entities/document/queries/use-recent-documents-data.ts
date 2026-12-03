import { useQuery } from '@tanstack/react-query'

import { fetchRecentDocuments } from '../api/document-api'

import { DOCUMENT_QUERY_KEYS } from './query-keys'

/** 발급하면 mutation이 무효화하므로 길게 둬도 된다(다른 기기 발급은 1분 안에 따라온다). */
const STALE_TIME_MS = 60_000

/** 최근 발급한 서류(서버가 정한 개수, 최근 것부터). */
export function useRecentDocumentsData() {
  return useQuery({
    queryKey: DOCUMENT_QUERY_KEYS.recent,
    queryFn: ({ signal }) => fetchRecentDocuments(signal),
    staleTime: STALE_TIME_MS,
  })
}
