import type { DepositAccount } from '@/entities/settlement'
import type { Locale } from '@/shared/bridge'
import { addMonths, todayKey } from '@/shared/lib/date'

/**
 * 정산 화면 전용 문구·날짜 도우미. 사전(i18n)에 보간이 없어 `{name}` 자리만 직접 바꾼다.
 * 다른 탭도 필요해지면 `shared/i18n`에 `t(key, vars)`로 올린다.
 */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name]
    return value === undefined ? match : String(value)
  })
}

const INTL: Record<Locale, string> = { ko: 'ko-KR', en: 'en-US' }

// 날짜·월 키는 이미 한국 날짜이므로 UTC로 만들어 UTC로 읽는다(시간대 이중 변환 방지, shared/lib/format과 같은 방식).
const utc = (year: number, month: number, day = 1) => new Date(Date.UTC(year, month - 1, day))

function parseKey(key: string): [number, number, number] {
  const [year = 1970, month = 1, day = 1] = key.split('-').map(Number)
  return [year, month, day]
}

const monthLong = new Map<Locale, Intl.DateTimeFormat>()
const monthDay = new Map<Locale, Intl.DateTimeFormat>()

function formatter(cache: Map<Locale, Intl.DateTimeFormat>, locale: Locale, options: Intl.DateTimeFormatOptions) {
  let value = cache.get(locale)
  if (!value) {
    value = new Intl.DateTimeFormat(INTL[locale], { timeZone: 'UTC', ...options })
    cache.set(locale, value)
  }
  return value
}

/** 월 키(YYYY-MM) → ko "2026년 11월", en "November 2026" */
export function formatMonth(monthKey: string, locale: Locale): string {
  const [year, month] = parseKey(monthKey)
  return formatter(monthLong, locale, { year: 'numeric', month: 'long' }).format(utc(year, month))
}

/** 날짜 키 → ko "11월 30일", en "Nov 30" (요일 없이 짧게: 기간 표기용) */
export function formatMonthDay(dateKey: string, locale: Locale): string {
  const [year, month, day] = parseKey(dateKey)
  return formatter(monthDay, locale, { month: locale === 'ko' ? 'long' : 'short', day: 'numeric' }).format(
    utc(year, month, day),
  )
}

/** 기간: 하루면 날짜 하나, 아니면 "11월 26일 ~ 11월 27일" */
export function formatDateRange(from: string, to: string, locale: Locale): string {
  if (from === to) return formatMonthDay(from, locale)
  return `${formatMonthDay(from, locale)} ~ ${formatMonthDay(to, locale)}`
}

export const currentMonthKey = () => todayKey().slice(0, 7)

/** 월 키에 달을 더한다. */
export const addMonthKey = (monthKey: string, months: number) => addMonths(`${monthKey}-01`, months).slice(0, 7)

/** 계좌는 은행명과 끝 4자리만 보여준다. 화면용 글자와 스크린리더용 문장을 함께 돌려준다. */
export function accountText(account: DepositAccount, template: string, labelTemplate: string) {
  const vars = { bank: account.bankName, last4: account.last4 }
  return { text: fill(template, vars), label: fill(labelTemplate, vars) }
}
