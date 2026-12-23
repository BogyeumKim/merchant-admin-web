import { z } from 'zod'

import { apiJson, toQueryString } from '@/shared/api'

import { SCOPE_LEVELS, type ScopeFilter, type ScopeLevel } from '../model/scope'

/** 한 번에 그리는 단계 항목 수 상한. 넘으면 화면이 "검색으로 찾아 주세요"를 안내한다(1,284곳 칩을 모두 그리지 않게). */
export const SCOPE_NODE_MAX_SIZE = 50

/** 범위 단계 항목 하나(총판·대리점·딜러·그룹, 가맹점 단계면 가맹점). `merchantCount`는 그 아래 가맹점 수. */
const scopeNodeSchema = z.object({
  level: z.enum(SCOPE_LEVELS),
  id: z.string(),
  name: z.string(),
  merchantCount: z.number().int().min(0),
})
export type ScopeNode = z.infer<typeof scopeNodeSchema>

const scopeNodePageSchema = z.object({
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

/** `GET /api/merchants/scope-nodes`: 필터 시트의 가맹점 단계 목록(가맹점이 많은 순). 범위 밖 부모는 빈 목록이다. */
export function fetchScopeNodes(params: ScopeNodeParams, signal?: AbortSignal): Promise<ScopeNodePage> {
  const { level, parent } = params
  const size = Math.min(params.size, SCOPE_NODE_MAX_SIZE)
  return apiJson(
    `/api/merchants/scope-nodes${toQueryString({ level, parentLevel: parent?.level, parentId: parent?.id, size })}`,
    scopeNodePageSchema,
    { signal },
  )
}
