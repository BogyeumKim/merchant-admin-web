/**
 * 쿼리 문자열에서 `keys`의 값을 읽고, 그 키만 뺀 나머지 쿼리를 돌려준다(초기 표시값·개발 시나리오·`nav.open` 쿼리 검사가 같이 쓴다).
 * - 값 읽기는 `URLSearchParams.get`과 같다: 키·값을 디코드(`+`는 공백)하고, 같은 키가 여러 번이면 첫 값. 없으면 `null`.
 *   디코드할 수 없는 바이트(`%E0` 등)는 U+FFFD로 바뀌어 허용 목록 검사에서 걸러진다.
 * - `rest`는 `keys`가 아닌 부분을 **원문 그대로** 이어 붙인 것이다(`?a=1&b=2`, 없으면 빈 문자열).
 *   `URLSearchParams.toString()`으로 다시 쓰면 다른 쿼리의 인코딩이 바뀔 수 있어(`%20` → `+` 등) 쓰지 않는다.
 * - `found`: `keys` 중 하나라도 있었는지(값이 틀려도 true: 주소에서 지울지 정할 때 쓴다).
 */
export function takeQueryParams<K extends string>(
  search: string,
  keys: readonly K[],
): { values: Record<K, string | null>; rest: string; found: boolean } {
  const query = search.startsWith('?') ? search.slice(1) : search
  const params = new URLSearchParams(query)
  const own = new Set<string>(keys)

  const parts = query.split('&').filter((part) => part !== '')
  const kept = parts.filter((part) => !own.has(keyOf(part)))

  const values = Object.fromEntries(keys.map((key) => [key, params.get(key)])) as Record<K, string | null>
  return { values, rest: kept.length > 0 ? `?${kept.join('&')}` : '', found: kept.length !== parts.length }
}

/** 쿼리 한 조각(`a=1`)의 키를 `URLSearchParams`와 같은 규칙으로 디코드해 읽는다. */
const keyOf = (part: string): string => new URLSearchParams(part).keys().next().value ?? ''
