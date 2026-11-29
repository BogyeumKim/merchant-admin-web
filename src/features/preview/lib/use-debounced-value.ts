import { useEffect, useState } from 'react'

/** 값이 `delayMs` 동안 바뀌지 않으면 그 값을 돌려준다(검색어 입력마다 요청하지 않게). 공용 훅이 생기면 그쪽으로 옮긴다. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}
