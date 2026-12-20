/**
 * 목록 조건과 주소·요청 값 사이의 순수 변환(React·브라우저 없이 테스트한다).
 */

/** 주소의 여러 상태 구분자. `status=canceled,partiallyCanceled`(앱 딥링크의 한 값 `status=processing`도 같은 규칙으로 읽힌다). */
const STATUS_SEPARATOR = ','

/**
 * 주소의 `status` 값 → 고른 상태 목록. 종류의 선택지에 있는 값만, 선택지 순서로, 중복 없이 남긴다(모르는 값·손으로 고친 값은 버린다).
 * `max`는 한 번에 고를 수 있는 수(상태를 탭으로 고르는 목록은 1). 빈 목록은 "전체"다.
 */
export function parseStatuses(raw: string | null, options: readonly { value: string }[], max: number): string[] {
  if (raw === null || raw === '') return []
  const picked = new Set(raw.split(STATUS_SEPARATOR))
  return options
    .map((option) => option.value)
    .filter((value) => picked.has(value))
    .slice(0, max)
}

/** 고른 상태 목록 → 주소의 `status` 값. 비었으면(전체) `undefined`라 주소에서 뺀다. */
export const formatStatuses = (statuses: readonly string[]): string | undefined =>
  statuses.length > 0 ? statuses.join(STATUS_SEPARATOR) : undefined

/** 검색어 길이 규칙(서버 계약). `min`보다 짧으면 찾지 않고, `max`를 넘으면 잘라 보낸다. */
export type SearchLength = { min: number; max: number }

/**
 * 검색칸 글자 → 목록 요청에 넣을 검색어. 앞뒤 공백을 빼고, 규칙보다 짧으면 `undefined`(검색하지 않음: 서버가 400으로 거절하는 길이를
 * 보내지 않는다). 규칙이 없으면 한 글자부터 찾는다. 긴 글자는 `max`에서 자른다(앞부분 검색이라 잘라도 찾는 범위가 넓어질 뿐이다).
 */
export function searchQueryOf(text: string, length: SearchLength | undefined): string | undefined {
  const trimmed = text.trim()
  if (trimmed.length < (length?.min ?? 1)) return undefined
  return length ? trimmed.slice(0, length.max) : trimmed
}

/** 글자는 넣었지만 규칙보다 짧아 아직 찾지 않는 상태(칸 아래 "N글자 이상 입력해 주세요"). */
export const isSearchTooShort = (text: string, length: SearchLength | undefined): boolean => {
  const trimmed = text.trim()
  return trimmed.length > 0 && trimmed.length < (length?.min ?? 1)
}
