import type { Locale } from '@/shared/bridge'
import { useLocale } from '@/shared/model/prefs-store'

import { en, type MessageKey, type Messages } from './locales/en'
import { ko } from './locales/ko'

/**
 * 작은 사전 기반 i18n. 언어는 앱이 정하고(`auth.token`/`prefs`), 웹은 ko/en 두 개뿐이며
 * 복수형·보간이 아직 없어 i18next(번들 수십 KB)를 넣지 않았다. 필요해지면 `t` 시그니처를 유지한 채 교체한다.
 */
const dictionaries: Record<Locale, Messages> = { ko, en }

export const translate = (locale: Locale, key: MessageKey): string => dictionaries[locale][key]

export function useT() {
  const locale = useLocale()
  return (key: MessageKey) => translate(locale, key)
}

export type { MessageKey }
