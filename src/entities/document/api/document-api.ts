import { z } from 'zod'

import type { ScopeFilter } from '@/entities/merchant'
import { dummyResponse } from '@/shared/api'

import { DOCUMENT_TYPES, type DocumentType } from '../model/document-type'

import { buildIssuedDocument, buildRecentDocuments } from './document-dummy'

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/

export const issuedDocumentSchema = z.object({
  id: z.string(),
  /** 서버가 매기는 서류 번호(더미는 `TEST-`로 시작하는 가짜 번호). */
  documentNumber: z.string(),
  type: z.enum(DOCUMENT_TYPES),
  /** 서류에 담긴 기간(한국 날짜 키, 양 끝 포함). */
  from: z.string().regex(DATE_KEY),
  to: z.string().regex(DATE_KEY),
  /** 서류의 가맹점 이름(서버 기준 값). `null`이면 계정 전체 가맹점 합산. */
  scopeName: z.string().nullable(),
  /** ISO 시각 */
  issuedAt: z.string(),
})
export type IssuedDocument = z.infer<typeof issuedDocumentSchema>

/** 최근 발급 목록은 서버가 정한 개수(최근 것부터)만 준다. 전체 이력 화면이 생기면 커서 목록 API로 나눈다. */
export const recentDocumentsSchema = z.object({ items: z.array(issuedDocumentSchema) })
export type RecentDocuments = z.infer<typeof recentDocumentsSchema>

/**
 * 발급 요청. 범위는 단계와 서버 id만 보낸다(이름은 서버가 정한다: 화면이 보낸 이름을 서류에 찍지 않게).
 * 파일은 만들지 않는다: WebView는 내려받기를 할 수 없고, 파일 전달 방식(앱 공유 시트 등)은 아직 정하지 않았다.
 */
export type IssueDocumentInput = {
  type: DocumentType
  from: string
  to: string
  scope: ScopeFilter | undefined
}

/** 서버: `apiJson('/api/documents/recent', recentDocumentsSchema, { signal })` */
export function fetchRecentDocuments(signal?: AbortSignal): Promise<RecentDocuments> {
  return dummyResponse(recentDocumentsSchema, () => buildRecentDocuments(), { signal })
}

/** 서버: `apiJson('/api/documents', issuedDocumentSchema, { method: 'POST', body: JSON.stringify(input) })` */
export function issueDocument(input: IssueDocumentInput): Promise<IssuedDocument> {
  return dummyResponse(issuedDocumentSchema, () => buildIssuedDocument(input))
}
