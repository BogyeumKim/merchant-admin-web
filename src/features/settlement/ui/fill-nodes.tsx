import { Fragment, type ReactNode } from 'react'

/**
 * `fill`의 노드판: 문구 안 `{name}` 자리에 `Amount` 같은 요소를 끼운다(금액 숨김을 따르게).
 * 어순이 언어마다 달라서 문구를 조각내지 않고 사전 문장 하나로 둔다.
 */
export function FillNodes({ template, vars }: { template: string; vars: Record<string, ReactNode> }) {
  const parts = template.split(/\{(\w+)\}/)
  return (
    <>
      {parts.map((part, index) => (
        // 홀수 칸이 자리 이름이다(split의 캡처 그룹).
        <Fragment key={index}>{index % 2 === 1 ? (vars[part] ?? `{${part}}`) : part}</Fragment>
      ))}
    </>
  )
}
