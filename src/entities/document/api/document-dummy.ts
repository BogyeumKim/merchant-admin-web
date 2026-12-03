import { dummyScopeName, getDummyMerchants } from '@/entities/merchant'
import { createSeededRandom, dummyNowMs } from '@/shared/api'
import { onSessionEnd } from '@/shared/auth'
import { addMonths, monthKeyOf, monthRange, todayKey } from '@/shared/lib/date'

import { DOCUMENT_TYPES } from '../model/document-type'

import type { IssueDocumentInput, IssuedDocument } from './document-api'

/** 최근 발급 목록에 보여 줄 개수(서버가 정한다고 가정). */
const RECENT_SIZE = 5
const INITIAL_COUNT = 3

/**
 * 이 탭(WebView)에서 발급한 더미 서류. 새로 발급하면 맨 앞에 넣어 최근 목록에 바로 보이게 한다.
 * 메모리에만 있어 새로고침하면 처음 시드 목록으로 돌아간다. 서버가 생기면 이 파일과 함께 지운다.
 */
let issued: IssuedDocument[] | null = null
/** 이 탭에서 새로 발급한 서류 번호(처음 시드 서류 다음부터). */
let sequence = INITIAL_COUNT
// 로그아웃하면 지운다: 다음 계정이 이전 계정이 발급한 (더미) 서류를 보지 않게.
onSessionEnd(() => {
  issued = null
})

/** 누가 봐도 가짜인 서류 번호: `TEST-20261203-0001`. */
const documentNumber = (issuedAt: string, serial: number) =>
  `TEST-${issuedAt.slice(0, 10).replaceAll('-', '')}-${String(serial).padStart(4, '0')}`

function initialDocuments(): IssuedDocument[] {
  const random = createSeededRandom(20261203)
  const merchants = getDummyMerchants()
  const today = todayKey()
  return Array.from({ length: INITIAL_COUNT }, (_, index) => {
    // 지난달부터 한 달씩 거슬러 발급해 둔 서류.
    const month = monthKeyOf(addMonths(`${monthKeyOf(today)}-01`, -(index + 1)))
    const { from, to } = monthRange(month, today)
    // 더미의 "지금"(오늘 9시)부터 거슬러 정한다. 번호도 순번으로 정해 로그아웃 뒤 다시 만들어도 같은 값이다.
    const issuedAt = new Date(dummyNowMs(today) - (index + 1) * random.int(2, 9) * 86_400_000).toISOString()
    return {
      id: `doc-seed-${index + 1}`,
      documentNumber: documentNumber(issuedAt, index + 1),
      // 종류는 돌려 가며(세 종류가 모두 보이게).
      type: DOCUMENT_TYPES[index % DOCUMENT_TYPES.length] ?? 'sales-slip',
      from,
      to,
      scopeName: random.chance(0.5) ? null : (merchants[index]?.name ?? null),
      issuedAt,
    }
  })
}

function documents(): IssuedDocument[] {
  issued ??= initialDocuments()
  return issued
}

export function buildRecentDocuments() {
  return { items: documents().slice(0, RECENT_SIZE) }
}

export function buildIssuedDocument(input: IssueDocumentInput): IssuedDocument {
  const issuedAt = new Date().toISOString()
  sequence += 1
  const document: IssuedDocument = {
    id: `doc-${Date.now()}`,
    documentNumber: documentNumber(issuedAt, sequence),
    type: input.type,
    from: input.from,
    to: input.to,
    // 이름은 서버(여기서는 더미 범위)가 정한다. 더미에 없는 범위여도 "전체"로 보이지 않게 id를 남긴다.
    scopeName: input.scope ? (dummyScopeName(input.scope.level, input.scope.id) ?? input.scope.id) : null,
    issuedAt,
  }
  issued = [document, ...documents()]
  return document
}
