import type { CSSProperties } from 'react'

/**
 * 시안 안 포커스 링은 중립(ink)으로 둔다. 공용 `ring` 토큰이 브랜드 빨강이라 검색칸 포커스가 오류처럼 보이기 때문.
 * 공용 TextField·토큰은 건드리지 않는다(보고 사항). 클래스가 아닌 인라인 변수로 둔다: 클래스로 쓰면 Tailwind가
 * 운영 CSS에도 규칙을 만든다.
 */
export const NEUTRAL_RING = { '--ring': 'var(--ink)' } as CSSProperties
