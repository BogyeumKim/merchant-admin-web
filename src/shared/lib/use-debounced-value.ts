import { useEffect, useState } from 'react'

/**
 * 값이 `delayMs` 동안 바뀌지 않으면 그 값을 돌려준다(검색어를 입력할 때마다 요청하지 않게).
 * 예: `const debounced = useDebouncedValue(keyword.trim(), 300)` → `debounced`를 쿼리 키에 넣는다.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}
