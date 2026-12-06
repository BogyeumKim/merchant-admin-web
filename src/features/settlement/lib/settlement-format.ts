import type { DepositAccount } from '@/entities/settlement'
import type { Locale } from '@/shared/bridge'
import type { Translate } from '@/shared/i18n'
import { bankName } from '@/shared/lib/bank'
import { addMonths, todayKey } from '@/shared/lib/date'

/** 정산 화면 전용 날짜·계좌 도우미. 문구 보간은 `shared/i18n`의 `t(key, vars)`를 쓴다. */

const INTL: Record<Locale, string> = { ko: 'ko-KR', en: 'en-US' }

// 날짜·월 키는 이미 한국 날짜이므로 UTC로 만들어 UTC로 읽는다(시간대 이중 변환 방지, shared/lib/format과 같은 방식).
const utc = (year: number, month: number, day = 1) => new Date(Date.UTC(year, month - 1, day))

function parseKey(key: string): [number, number, number] {
  const [year = 1970, month = 1, day = 1] = key.split('-').map(Number)
  return [year, month, day]
}

const monthLong = new Map<Locale, Intl.DateTimeFormat>()
const monthNameLong = new Map<Locale, Intl.DateTimeFormat>()
const monthNameShort = new Map<Locale, Intl.DateTimeFormat>()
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

/**
 * 기간 이동 줄·빈 상태의 달 이름: 올해면 달만(ko "12월", en "December", 토스 "◀ 12월 ▶"), 다른 해면 연도까지("2025년 11월").
 */
export function formatMonthLabel(monthKey: string, locale: Locale, currentMonth: string): string {
  return monthKey.slice(0, 4) === currentMonth.slice(0, 4)
    ? formatMonthName(monthKey, locale)
    : formatMonth(monthKey, locale)
}

/** 달 이름만. ko "12월", en "December"(`short`면 "Dec": 월 선택 시트 칸처럼 연도 제목 아래 좁은 칸). */
export function formatMonthName(monthKey: string, locale: Locale, width: 'long' | 'short' = 'long'): string {
  const [year, month] = parseKey(monthKey)
  const cache = width === 'long' ? monthNameLong : monthNameShort
  return formatter(cache, locale, { month: locale === 'ko' ? 'long' : width }).format(utc(year, month))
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
export function accountText(account: DepositAccount, t: Translate) {
  const vars = { bank: bankName(account.bankCode, t), last4: account.last4 }
  return { text: t('settle.account', vars), label: t('settle.accountLabel', vars) }
}
