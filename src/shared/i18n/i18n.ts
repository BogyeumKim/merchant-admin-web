import type { Locale } from '@/shared/bridge'
import { useLocale } from '@/shared/model/prefs-store'

import { en, type MessageKey, type Messages } from './locales/en'
import { ko } from './locales/ko'

/**
 * 작은 사전 기반 i18n. 언어는 앱이 정하고(`auth.token`/`prefs`), 웹은 ko/en 두 개뿐이며
 * 복수형이 아직 없어 i18next(번들 수십 KB)를 넣지 않았다. 필요해지면 `t` 시그니처를 유지한 채 교체한다.
 *
 * 보간: 문구 안 `{name}` 자리는 `t(key, { name })`로 채운다. 자리 이름은 기준 사전(`en.ts`)의 문자열에서 타입으로 뽑으므로
 * 자리가 있는 키에 값을 빠뜨리거나 이름을 틀리면 컴파일 에러가 난다. 요소(`Amount` 등)를 끼울 때는 `<Message>`.
 */
const dictionaries: Record<Locale, Messages> = { ko, en }

/** `'Fee {fee} + VAT {vat}'` → `'fee' | 'vat'` */
type Placeholders<S extends string> = S extends `${string}{${infer Name}}${infer Rest}`
  ? Name | Placeholders<Rest>
  : never
export type MessagePlaceholders<K extends MessageKey> = Placeholders<(typeof en)[K]>

/** 자리표시가 있는 키 */
export type TemplateKey = {
  [K in MessageKey]: [MessagePlaceholders<K>] extends [never] ? never : K
}[MessageKey]
type PlainKey = Exclude<MessageKey, TemplateKey>

export type MessageVars<K extends MessageKey, V = string | number> = Record<MessagePlaceholders<K>, V>

/**
 * 키에 따라 두 번째 인자를 정한다: 자리가 없으면 없음, 있으면 필수.
 * 키가 넓은 `MessageKey`처럼 섞여 있으면(설정 객체에서 꺼낸 키 등) 정적으로 알 수 없어 선택 인자로 둔다.
 */
type TranslateArgs<K extends MessageKey> = [K] extends [PlainKey]
  ? []
  : [K] extends [TemplateKey]
    ? [vars: MessageVars<K>]
    : [vars?: Partial<Record<string, string | number>>]

export type Translate = <K extends MessageKey>(key: K, ...args: TranslateArgs<K>) => string

const PLACEHOLDER = /\{(\w+)\}/g

/** `{name}` 자리를 값으로 바꾼다. 값이 없는 자리는 그대로 남긴다(빠진 값이 화면에서 바로 보이게). */
export function interpolate(template: string, vars?: Partial<Record<string, string | number>>): string {
  if (!vars) return template
  return template.replace(PLACEHOLDER, (match, name: string) => {
    const value = vars[name]
    return value === undefined ? match : String(value)
  })
}

/** 채우기 전 사전 원문. `<Message>`가 요소를 끼울 때만 쓴다(패키지 밖으로 내보내지 않음). */
export const messageTemplate = (locale: Locale, key: MessageKey): string => dictionaries[locale][key]

export const translate = <K extends MessageKey>(locale: Locale, key: K, ...args: TranslateArgs<K>): string =>
  interpolate(dictionaries[locale][key], args[0])

export function useT(): Translate {
  const locale = useLocale()
  return (key, ...args) => translate(locale, key, ...args)
}

export type { MessageKey }
