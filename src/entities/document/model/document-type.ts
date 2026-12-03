/**
 * 발급할 수 있는 서류 종류. 값은 URL 조각(`/menu/documents/<type>`)과 i18n 키(`doc.type.<type>`)에 그대로 쓴다.
 * 순서 = 화면 순서.
 */
export const DOCUMENT_TYPES = ['sales-slip', 'settlement-statement', 'transaction-confirmation'] as const
export type DocumentType = (typeof DOCUMENT_TYPES)[number]

export const isDocumentType = (value: string | undefined): value is DocumentType =>
  DOCUMENT_TYPES.some((type) => type === value)
