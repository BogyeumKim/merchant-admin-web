/**
 * 카드 맨 위 줄바꿈하지 않는 큰 금액. AGENTS.md 글자 크기 규칙의 "토큰 기준 화면 폭 상한"
 * (`text-3xl text-[length:min(var(--text-3xl),9vw)]`)을 따른다. 큰 글씨(175%)에서 숫자 중간이 끊기거나
 * 가로로 넘치지 않게 한다.
 */
export const NOWRAP_AMOUNT_CLASS =
  'text-3xl text-[length:min(var(--text-3xl),9vw)] font-bold tracking-tight whitespace-nowrap'
