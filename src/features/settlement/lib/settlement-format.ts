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

/**
 * 정산 내역 "◀ 12월 ▶"의 마지막 달(다음 달 열기 규칙, 2026-12-06 결정).
 * 이번 달과 "입금 예정이 있는 가장 늦은 날"(`scheduledUntil`, 서버 값)이 든 달 중 늦은 쪽까지 연다.
 * - 정산은 D+1 영업일이라 앞으로의 입금 예정은 며칠 뒤까지만 있다. 늘 다음 달을 열면 한 달 중 대부분은 빈 달로 가는
 *   길이 되고, 월말(말일, 다음 영업일이 다음 달, 연휴)에는 다음 달 초 입금 예정이 있어야 한다.
 * - 정산 주기(D+2·주 정산)·공휴일·보류 해제일은 서버가 안다. 웹은 영업일을 계산하지 않고 서버가 준 날짜만 본다.
 * - 토스 소비 화면의 "볼 것이 있는 달까지만 ▶" 규칙을 앞으로 올 입금까지 넓힌 것이다.
 */
export function latestOpenMonth(currentMonth: string, scheduledUntil: string | null | undefined): string {
  const scheduledMonth = scheduledUntil?.slice(0, 7)
  return scheduledMonth !== undefined && scheduledMonth > currentMonth ? scheduledMonth : currentMonth
}

/** 월 키에 달을 더한다. */
export const addMonthKey = (monthKey: string, months: number) => addMonths(`${monthKey}-01`, months).slice(0, 7)

/** 계좌는 은행명과 끝 4자리만 보여준다. 화면용 글자와 스크린리더용 문장을 함께 돌려준다. */
export function accountText(account: DepositAccount, t: Translate) {
  const vars = { bank: bankName(account.bankCode, t), last4: account.last4 }
  return { text: t('settle.account', vars), label: t('settle.accountLabel', vars) }
}
