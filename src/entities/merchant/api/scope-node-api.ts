import { z } from 'zod'

import { dummyResponse } from '@/shared/api'

import { SCOPE_LEVELS, type ScopeFilter, type ScopeLevel } from '../model/scope'

import { buildScopeNodes } from './merchant-dummy'

/** 한 번에 그리는 단계 항목 수 상한. 넘으면 화면이 "검색으로 찾아 주세요"를 안내한다(1,284곳 칩을 모두 그리지 않게). */
export const SCOPE_NODE_MAX_SIZE = 50

/** 범위 단계 항목 하나(총판·대리점·딜러·그룹, 가맹점 단계면 가맹점). `merchantCount`는 그 아래 가맹점 수. */
export const scopeNodeSchema = z.object({
  level: z.enum(SCOPE_LEVELS),
  id: z.string(),
  name: z.string(),
  merchantCount: z.number().int().min(0),
})
export type ScopeNode = z.infer<typeof scopeNodeSchema>

export const scopeNodePageSchema = z.object({
  items: z.array(scopeNodeSchema),
  /** 부모 아래 이 단계 항목 전체 수(`items`는 `size`개까지만). */
  totalCount: z.number().int().min(0),
})
export type ScopeNodePage = z.infer<typeof scopeNodePageSchema>

export type ScopeNodeParams = {
  level: ScopeLevel
  /** 없으면 계정 전체 아래 이 단계 항목 전부(단계 탭을 잠그지 않는다). */
  parent?: ScopeFilter
  /** 최대 `SCOPE_NODE_MAX_SIZE` */
  size: number
}

/**
 * 필터 시트의 가맹점 단계 목록. 서버 계약 전이라 더미다.
 * TODO(서버 계약): `GET /api/merchants/scope-nodes?level&parentLevel&parentId&size` 같은 API가 정해지면 아래 한 줄을
 * `apiJson(\`/api/...${toQueryString({ level, parentLevel: parent?.level, parentId: parent?.id, size })}\`, scopeNodePageSchema, { signal })`로
 * 바꾸고 `buildScopeNodes`(merchant-dummy.ts)를 지운다(docs/pending-decisions.md "범위 단계 목록 API").
 */
export function fetchScopeNodes(params: ScopeNodeParams, signal?: AbortSignal): Promise<ScopeNodePage> {
  const size = Math.min(params.size, SCOPE_NODE_MAX_SIZE)
  return dummyResponse(scopeNodePageSchema, () => buildScopeNodes({ ...params, size }), { signal })
}
