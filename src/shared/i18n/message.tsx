import { Fragment, type ReactNode } from 'react'

import { useLocale } from '@/shared/model/prefs-store'

import { messageTemplate, type MessageVars, type TemplateKey } from './i18n'

/**
 * `t(key, vars)`의 요소판: 문구 안 `{name}` 자리에 `Amount` 같은 요소를 끼운다(금액 숨김을 따르게).
 * 어순이 언어마다 달라서 문구를 조각내지 않고 사전 문장 하나로 둔다. 자리 이름은 `t`와 같이 타입으로 검사한다.
 * 예: `<Message k="settle.pre.feeLine" vars={{ fee: <Amount value={fee} /> }} />`
 */
export function Message<K extends TemplateKey>({ k, vars }: { k: K; vars: MessageVars<K, ReactNode> }) {
  const locale = useLocale()
  const values: Partial<Record<string, ReactNode>> = vars
  // 복수형 키면 `count`(숫자)로 문장을 고른다. 문자열 키에서는 쓰이지 않는다.
  const parts = messageTemplate(locale, k, Number(values.count)).split(/\{(\w+)\}/)
  return (
    <>
      {parts.map((part, index) => (
        // 홀수 칸이 자리 이름이다(split의 캡처 그룹).
        <Fragment key={index}>{index % 2 === 1 ? (values[part] ?? `{${part}}`) : part}</Fragment>
      ))}
    </>
  )
}
