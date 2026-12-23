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
// 날짜 키(YYYY-MM-DD)는 `toDate`가 한국 자정으로 읽으므로 한국 시간대로 다시 읽으면 같은 날이다(키 표기는 모두 이 방식).
const dayHeading = perLocale((tag) =>
  tag === 'ko-KR'
    ? new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, month: 'long', day: 'numeric', weekday: 'short' })
    : new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, month: 'short', day: 'numeric', weekday: 'short' }),
)
// 목록 날짜 머리는 요일을 다 쓴다(토스와 같은 "12월 1일 화요일" 꼴). 상세 값·달력 칸은 짧은 요일(dayHeading).
const dateGroupHeading = perLocale(
  (tag) =>
    new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, month: 'long', day: 'numeric', weekday: 'long' }),
)

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/**
 * 오프셋 없는 서버 시각(Java `LocalDateTime`, 예: "2026-12-06T09:30:00"). 서버가 한국 시간으로 준다.
 * JS `new Date()`는 오프셋 없는 시각을 기기 시간대로 읽으므로(해외 기기에서 시각이 밀린다) `toDate`가 +09:00을 붙여 읽는다.
 * zod 스키마도 이 모양으로 검증한다(`z.string().regex(LOCAL_DATE_TIME)`).
 */
export const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?$/

/**
 * 서버 값(ISO 문자열·epoch ms)을 Date로. 날짜만 있는 문자열은 한국 날짜의 자정, 오프셋 없는 시각(`LOCAL_DATE_TIME`)은
 * 한국 시각으로 본다(한국은 서머타임이 없어 +09:00 고정).
 */
export function toDate(input: string | number | Date): Date {
  if (input instanceof Date) return input
  if (typeof input === 'string' && DATE_ONLY.test(input)) return new Date(`${input}T00:00:00+09:00`)
  if (typeof input === 'string' && LOCAL_DATE_TIME.test(input)) return new Date(`${input}+09:00`)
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

/** 날짜 + 짧은 요일(상세 값·달력 칸). 날짜 키(YYYY-MM-DD)를 받는다. ko "11월 29일 (일)", en "Sun, Nov 29" */
export const formatDayHeading = (dateKey: string, locale: Locale) => dayHeading(locale).format(toDate(dateKey))

/** 목록 날짜 머리(`DateGroupHeader`). 날짜 키를 받는다. ko "11월 29일 일요일", en "Sunday, November 29" */
export const formatDateGroupHeading = (dateKey: string, locale: Locale) =>
  dateGroupHeading(locale).format(toDate(dateKey))

// ---- 화면 날짜 표기 한 곳(목록 머리·상세 값·요약 줄) ----

const seoulYear = new Intl.DateTimeFormat('en-US', { timeZone: BUSINESS_TIME_ZONE, year: 'numeric' })
// 날짜 키도 `toDate`가 한국 자정으로 읽으므로 한국 시간대로 다시 읽으면 같은 날이다.
const labelDate = perLocale(
  (tag) =>
    new Intl.DateTimeFormat(tag, {
      timeZone: BUSINESS_TIME_ZONE,
      month: tag === 'ko-KR' ? 'long' : 'short',
      day: 'numeric',
      weekday: 'short',
    }),
)
const labelDateWithYear = perLocale(
  (tag) =>
    new Intl.DateTimeFormat(tag, {
      timeZone: BUSINESS_TIME_ZONE,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      weekday: 'short',
    }),
)
// ko Intl은 연도가 붙으면 요일 괄호를 빼고("2025년 12월 7일 일") 올해 표기와 모양이 달라진다. 연도만 앞에 붙인다.
const koYear = new Intl.DateTimeFormat('ko-KR', { timeZone: BUSINESS_TIME_ZONE, year: 'numeric' })
const labelDateTime = perLocale(
  (tag) =>
    new Intl.DateTimeFormat(tag, {
      timeZone: BUSINESS_TIME_ZONE,
      month: tag === 'ko-KR' ? 'long' : 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }),
)
const labelDateTimeWithYear = perLocale(
  (tag) =>
    new Intl.DateTimeFormat(tag, {
      timeZone: BUSINESS_TIME_ZONE,
      year: 'numeric',
      month: tag === 'ko-KR' ? 'long' : 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }),
)

/** 한국 시간 기준으로 `now`와 같은 해인지(올해면 연도를 빼고 줄인다: 토스·SOL 날짜 표기). */
const isSameSeoulYear = (date: Date, now: number | Date) => seoulYear.format(date) === seoulYear.format(now)

/**
 * 날짜만(요일 포함). 화면의 날짜 표기는 이것으로 맞춘다.
 * ko "12월 7일 (월)", 올해가 아니면 "2025년 12월 7일 (월)". en "Mon, Dec 7"·"Mon, Dec 7, 2025"(Intl 그대로).
 * 날짜 키(YYYY-MM-DD)·서버 시각·epoch ms 모두 받는다. `now`는 올해 판단 기준(목록은 받아 온 시각을 넘겨도 된다).
 */
export function formatDateLabel(
  input: string | number | Date,
  locale: Locale,
  now: number | Date = Date.now(),
): string {
  const date = toDate(input)
  if (isSameSeoulYear(date, now)) return labelDate(locale).format(date)
  return locale === 'ko'
    ? `${koYear.format(date)} ${labelDate(locale).format(date)}`
    : labelDateWithYear(locale).format(date)
}

/**
 * 날짜 + 시각(24시간제). ko "12월 6일 08:34", 올해가 아니면 "2025년 12월 6일 08:34". en "Dec 6, 08:34"·"Dec 6, 2025, 08:34".
 * 요일은 넣지 않는다(시각이 붙으면 한 줄이 길어져 좁은 칸에서 꺾인다).
 */
export function formatDateTimeLabel(
  input: string | number | Date,
  locale: Locale,
  now: number | Date = Date.now(),
): string {
  const date = toDate(input)
  return (isSameSeoulYear(date, now) ? labelDateTime : labelDateTimeWithYear)(locale).format(date)
}

// ---- 알림 목록의 상대 시각 ----

const relativeTime = perLocale((tag) => new Intl.RelativeTimeFormat(tag, { numeric: 'auto' }))
const seoulMonthDay = perLocale((tag) =>
  tag === 'ko-KR'
    ? new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, month: 'long', day: 'numeric' })
    : new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, month: 'short', day: 'numeric' }),
)

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

/**
 * 알림 시각(토스 알림): 1분 안 "지금", 1시간 안 "51분 전", 하루 안 "10시간 전", 그 뒤로 "12월 4일"(해가 다르면 "2025.12.04").
 * 날짜는 한국 시간 기준이다. `now`는 부르는 쪽이 준다(렌더 중 `Date.now()`를 부르지 않게: 목록은 받아 온 시각을 넘긴다).
 * 기기 시계가 서버보다 늦어 미래 시각이 되면 "지금"으로 둔다.
 */
export function formatRelativeTime(input: string | number | Date, now: number, locale: Locale): string {
  const date = toDate(input)
  const elapsed = Math.max(0, now - date.getTime())
  if (elapsed < MINUTE_MS) return relativeTime(locale).format(0, 'second')
  if (elapsed < HOUR_MS) return relativeTime(locale).format(-Math.floor(elapsed / MINUTE_MS), 'minute')
  if (elapsed < DAY_MS) return relativeTime(locale).format(-Math.floor(elapsed / HOUR_MS), 'hour')
  return seoulYear.format(date) === seoulYear.format(now)
    ? seoulMonthDay(locale).format(date)
    : formatDate(date, locale)
}

// ---- 차트·리포트용 짧은 표기 ----

const compactNumber = perLocale((tag) => new Intl.NumberFormat(tag, { notation: 'compact', maximumFractionDigits: 1 }))
// 반올림 자릿수를 주지 않으면 Intl 기본(정수부는 그대로, 2자리 미만일 때만 소수 한 자리)이라 가장 짧다.
const compactApprox = perLocale((tag) => new Intl.NumberFormat(tag, { notation: 'compact' }))
const percentFormat = perLocale((tag) => new Intl.NumberFormat(tag, { style: 'percent', maximumFractionDigits: 1 }))
const keyMonthDay = perLocale((tag) =>
  tag === 'ko-KR'
    ? new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, month: 'long', day: 'numeric' })
    : new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, month: 'short', day: 'numeric' }),
)
const keyYearMonth = perLocale(
  (tag) => new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, year: 'numeric', month: 'long' }),
)
type WeekdayWidth = 'narrow' | 'short' | 'long'
const weekdayFormat: Record<WeekdayWidth, ReturnType<typeof perLocale<Intl.DateTimeFormat>>> = {
  narrow: perLocale((tag) => new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, weekday: 'narrow' })),
  short: perLocale((tag) => new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, weekday: 'short' })),
  long: perLocale((tag) => new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, weekday: 'long' })),
}

/** 날짜 키 또는 달 키(`YYYY-MM`) → 그 달 1일 한국 자정(달 이름 표기용). */
const monthStart = (key: string) => toDate(`${key.slice(0, 7)}-01`)

/** 축 눈금처럼 좁은 칸의 숫자. ko "120만", en "1.2M" (금액 단위 글자는 붙이지 않는다) */
export const formatCompactNumber = (value: number, locale: Locale) => compactNumber(locale).format(value)

/**
 * 달력 칸처럼 아주 좁은 자리의 어림 금액. ko "1901만"·"125만"·"1.2억", en "19M"·"1.3M"·"450K".
 * 정확한 값은 옆이나 아래(합계·내역)가 알려 줄 때만 쓴다. 축 눈금은 값이 정확해야 하므로 `formatCompactNumber`
 * (예: 1,250만 눈금이 en "13M"으로 바뀌면 안 된다).
 */
export const formatCompactApprox = (value: number, locale: Locale) => compactApprox(locale).format(value)

/** 비율(0.123 → "12.3%"). 부호는 붙이지 않는다(방향은 부르는 쪽이 글자로 붙인다). */
export const formatPercent = (ratio: number, locale: Locale) => percentFormat(locale).format(ratio)

/** 날짜 키 → ko "12월 3일", en "Dec 3" (요일 없이 짧게: 기간·축 표기용) */
export const formatMonthDay = (dateKey: string, locale: Locale) => keyMonthDay(locale).format(toDate(dateKey))

/** 날짜 키 둘 → ko "12월 4일~6일"·"11월 27일~12월 1일", en "Dec 4 – 6". 같은 날이면 날짜 하나. */
export const formatMonthDayRange = (from: string, to: string, locale: Locale) =>
  keyMonthDay(locale).formatRange(toDate(from), toDate(to))

/** 날짜 키(그 달 아무 날) 또는 달 키(`YYYY-MM`) → ko "2026년 12월", en "December 2026" */
export const formatYearMonth = (dateKey: string, locale: Locale) => keyYearMonth(locale).format(monthStart(dateKey))

const keyMonthLong = perLocale((tag) => new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, month: 'long' }))
// 한국어는 "12월"이 이미 짧아 long 그대로 쓴다.
const keyMonthShort = perLocale(
  (tag) => new Intl.DateTimeFormat(tag, { timeZone: BUSINESS_TIME_ZONE, month: tag === 'ko-KR' ? 'long' : 'short' }),
)

/** 달 이름만. ko "12월", en "December"(`short`면 "Dec": 월 선택 시트 칸처럼 연도 제목 아래 좁은 칸). */
export const formatMonthName = (monthKey: string, locale: Locale, width: 'long' | 'short' = 'long') =>
  (width === 'long' ? keyMonthLong : keyMonthShort)(locale).format(monthStart(monthKey))

/**
 * 기간 이동 줄·요약 줄·빈 상태의 달 이름: 올해면 달만(ko "12월", en "December", 토스 "◀ 12월 ▶"),
 * 다른 해면 연도까지("2025년 11월").
 */
export const formatMonthLabel = (monthKey: string, locale: Locale, currentMonth: string) =>
  monthKey.slice(0, 4) === currentMonth.slice(0, 4)
    ? formatMonthName(monthKey, locale)
    : formatYearMonth(monthKey, locale)

/**
 * 날짜 키의 요일. ko는 "월"·"월"·"월요일", en은 "M"·"Mon"·"Monday".
 * `narrow`는 차트 눈금처럼 칸이 좁을 때(영어 "Mon"은 큰 글씨 7칸에서 서로 겹친다).
 */
export const formatWeekday = (dateKey: string, locale: Locale, width: WeekdayWidth = 'short') =>
  weekdayFormat[width](locale).format(toDate(dateKey))

/**
 * 일요일부터 7개 요일 이름(달력 머리). `narrow`는 칸에 보이는 글자(ko "일", en "S"), `long`은 스크린리더용.
 * 2023-01-01이 일요일이라 그날부터 하루씩 더한다.
 */
export function weekdayNames(locale: Locale): { narrow: string; long: string }[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = toDate(`2023-01-0${index + 1}`)
    return { narrow: weekdayFormat.narrow(locale).format(date), long: weekdayFormat.long(locale).format(date) }
  })
}

// 퍼센트는 소수 둘째 자리까지 늘 보여 준다(2.5%와 2.50%가 다른 값처럼 보이지 않게, 수수료율 표기 관례).
const feeRateFormat = perLocale(
  (tag) => new Intl.NumberFormat(tag, { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 }),
)

/** 수수료율 퍼센트 값(2.5 = 2.5%) → "2.50%". 비율(0.123)을 받는 `formatPercent`와 다르다. */
export const formatFeeRate = (percent: number, locale: Locale) => feeRateFormat(locale).format(percent / 100)
