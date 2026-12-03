import type { Locale } from '@/shared/bridge'
import { useLocale } from '@/shared/model/prefs-store'

import { formatNumber } from '@/shared/lib/format'

import { en, type MessageKey, type Messages, type PluralMessage } from './locales/en'
import { ko } from './locales/ko'

/**
 * 작은 사전 기반 i18n. 언어는 앱이 정하고(`auth.token`/`prefs`), 웹은 ko/en 두 개뿐이라
 * i18next(번들 수십 KB)를 넣지 않았다. 필요해지면 `t` 시그니처를 유지한 채 교체한다.
 *
 * 보간: 문구 안 `{name}` 자리는 `t(key, { name })`로 채운다. 자리 이름은 기준 사전(`en.ts`)의 문자열에서 타입으로 뽑으므로
 * 자리가 있는 키에 값을 빠뜨리거나 이름을 틀리면 컴파일 에러가 난다. 요소(`Amount` 등)를 끼울 때는 `<Message>`.
 *
 * 복수형: 사전 값을 CLDR 범주별 객체(`{ one: '{count} day', other: '{count} days' }`)로 두면 `t(key, { count })`의
 * 숫자로 `Intl.PluralRules`가 범주를 고른다(없는 범주는 `other`). 이런 키는 `count`가 숫자로 꼭 필요하고
 * `{count}`는 언어에 맞게 자릿수 구분해 넣는다(부르는 쪽에서 `formatNumber`하지 않는다). 한국어는 `other` 하나면 된다.
 */
const dictionaries: Record<Locale, Messages> = { ko, en }

/** `'Fee {fee} + VAT {vat}'` → `'fee' | 'vat'` */
type Placeholders<S extends string> = S extends `${string}{${infer Name}}${infer Rest}`
  ? Name | Placeholders<Rest>
  : never
/** 복수형 키(값이 범주별 객체)인지. */
type IsPlural<K extends MessageKey> = (typeof en)[K] extends string ? false : true
type TemplateOf<K extends MessageKey> = (typeof en)[K] extends infer V
  ? V extends string
    ? V
    : V[keyof V] & string
  : never
export type MessagePlaceholders<K extends MessageKey> = Placeholders<TemplateOf<K>>

/** 자리표시가 있는 키 */
export type TemplateKey = {
  [K in MessageKey]: [MessagePlaceholders<K>] extends [never] ? never : K
}[MessageKey]
type PlainKey = Exclude<MessageKey, TemplateKey>

/** 자리 값. 복수형 키의 `count`는 범주를 고르는 숫자다. */
export type MessageVars<K extends MessageKey, V = string | number> =
  IsPlural<K> extends true
    ? Record<Exclude<MessagePlaceholders<K>, 'count'>, V> & { count: number }
    : Record<MessagePlaceholders<K>, V>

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

const pluralRules = new Map<Locale, Intl.PluralRules>()

/** 복수형 값에서 `count`에 맞는 범주 문장(없는 범주는 `other`). */
function pluralTemplate(locale: Locale, entry: PluralMessage, count: number): string {
  let rules = pluralRules.get(locale)
  if (!rules) {
    rules = new Intl.PluralRules(locale)
    pluralRules.set(locale, rules)
  }
  return entry[rules.select(count)] ?? entry.other
}

/** 채우기 전 사전 원문(복수형 키면 `count`로 고른 문장). `<Message>`가 요소를 끼울 때만 쓴다(패키지 밖으로 내보내지 않음). */
export function messageTemplate(locale: Locale, key: MessageKey, count: number): string {
  const entry = dictionaries[locale][key]
  return typeof entry === 'string' ? entry : pluralTemplate(locale, entry, count)
}

export function translate<K extends MessageKey>(locale: Locale, key: K, ...args: TranslateArgs<K>): string {
  const vars: Partial<Record<string, string | number>> | undefined = args[0]
  const entry = dictionaries[locale][key]
  if (typeof entry === 'string') return interpolate(entry, vars)
  // 복수형 키는 타입상 `count`(숫자)가 꼭 있다. `{count}`는 언어에 맞게 자릿수를 구분해 넣는다.
  const count = Number(vars?.count)
  return interpolate(pluralTemplate(locale, entry, count), { ...vars, count: formatNumber(count, locale) })
}

export function useT(): Translate {
  const locale = useLocale()
  return (key, ...args) => translate(locale, key, ...args)
}

export type { MessageKey }
