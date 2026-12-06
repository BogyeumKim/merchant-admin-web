import type { Translate } from '@/shared/i18n'

import type { MenuItem } from './catalog'

/** 띄어쓰기·가운뎃점·대소문자를 무시한다("정산계좌", "정산 계좌·수수료" 모두 찾게). */
const IGNORED = /[\s·・,]/g
export const normalizeMenuQuery = (text: string) => text.replace(IGNORED, '').toLowerCase()

/**
 * 메뉴 검색: 지금 언어의 정적 제목·키워드 글자 안에서만 찾는다(서버 호출 없음). 이미 정규화한 검색어(`needle`)를 받는다.
 * 검색어는 화면 상태(메모리)에만 있고 URL·로그·저장소에 넣지 않는다.
 */
export function menuItemMatches(item: MenuItem, needle: string, t: Translate): boolean {
  // 글자마다 따로 본다: 이어 붙이면 제목 끝 + 키워드 앞이 엉뚱하게 맞는다.
  return [item.titleKey, ...(item.keywords ?? [])].some((key) => normalizeMenuQuery(t(key)).includes(needle))
}
