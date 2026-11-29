import type { Locale } from '@/shared/bridge'

/**
 * 화면 표시용 숫자·날짜 포맷. 언어는 인자로 받는다(컴포넌트는 `useLocale()` 값을 넘긴다).
 * 시각은 기기 시간대가 아니라 가맹점 영업 기준인 한국 시간으로 보여준다(해외에서 열어도 거래일이 바뀌지 않게).
 */
export const BUSINESS_TIME_ZONE = 'Asia/Seoul'

const INTL_LOCALE: Record<Locale, string> = { ko: 'ko-KR', en: 'en-US' }

/** `Intl` 포맷터 생성은 비싸므로 언어별로 한 번만 만든다(목록 행마다 포맷한다). */
function perLocale<T>(create: (tag: string) => T): (locale: Locale) => T {
  const cache = new Map<Locale, T>()
  return (locale) => {
    let formatter = cache.get(locale)
    if (formatter === undefined) {
      formatter = create(INTL_LOCALE[locale])
      cache.set(locale, formatter)
    }
    return formatter
  }
}

const numberFormat = perLocale((tag) => new Intl.NumberFormat(tag))
const krwFormat = perLocale((tag) => new Intl.NumberFormat(tag, { style: 'currency', currency: 'KRW' }))
const dateParts = perLocale(
  (tag) =>
    new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }),
)
const mediumDate = perLocale(
  (tag) =>
    new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, year: 'numeric', month: 'short', day: 'numeric' }),
)
const clock = perLocale(
  (tag) =>
    new Intl.DateTimeFormat(tag, {
      timeZone: BUSINESS_TIME_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }),
)
// 날짜 키(YYYY-MM-DD)는 이미 한국 날짜이므로 UTC 자정으로 만들어 UTC로 읽는다(시간대 이중 변환 방지).
const dayHeading = perLocale((tag) =>
  tag === 'ko-KR'
    ? new Intl.DateTimeFormat(tag, { timeZone: 'UTC', month: 'long', day: 'numeric', weekday: 'short' })
    : new Intl.DateTimeFormat(tag, { timeZone: 'UTC', month: 'short', day: 'numeric', weekday: 'short' }),
)

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/** 서버 값(ISO 문자열·epoch ms)을 Date로. 날짜만 있는 문자열은 한국 날짜의 자정으로 본다. */
export function toDate(input: string | number | Date): Date {
  if (input instanceof Date) return input
  if (typeof input === 'string' && DATE_ONLY.test(input)) return new Date(`${input}T00:00:00+09:00`)
  return new Date(input)
}

/** 1250000 → "1,250,000" */
export const formatNumber = (value: number, locale: Locale) => numberFormat(locale).format(value)

/** 원화. ko "1,250,000원", en "₩1,250,000". 음수는 앞에 "-"가 붙는다. */
export function formatWon(value: number, locale: Locale): string {
  return locale === 'ko' ? `${numberFormat(locale).format(value)}원` : krwFormat(locale).format(value)
}

/** ko "2026.11.29", en "Nov 29, 2026" */
export function formatDate(input: string | number | Date, locale: Locale): string {
  const date = toDate(input)
  if (locale !== 'ko') return mediumDate(locale).format(date)
  const parts = dateParts(locale).formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((entry) => entry.type === type)?.value ?? ''
  return `${part('year')}.${part('month')}.${part('day')}`
}

/** 24시간제 "14:07" */
export const formatTime = (input: string | number | Date, locale: Locale) => clock(locale).format(toDate(input))

/** "2026.11.29 14:07" */
export const formatDateTime = (input: string | number | Date, locale: Locale) =>
  `${formatDate(input, locale)} ${formatTime(input, locale)}`

/** 날짜 묶음 제목. 날짜 키(YYYY-MM-DD)를 받는다. ko "11월 29일 (일)", en "Sun, Nov 29" */
export function formatDayHeading(dateKey: string, locale: Locale): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  return dayHeading(locale).format(new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1)))
}
