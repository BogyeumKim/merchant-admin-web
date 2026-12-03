/**
 * 부가가치세 신고·납부 기간(국세청 일반 기준, 정적 정보). 서버 자료가 아니라 달력 규칙이라 화면에서 계산한다.
 * - 1기 예정 4/1~4/25(1~3월분), 1기 확정 7/1~7/25(1~6월분), 2기 예정 10/1~10/25(7~9월분), 2기 확정 다음 해 1/1~1/25(7~12월분).
 * - 예정신고는 법인 대상(개인 일반과세자·소규모 법인은 고지 납부), 확정신고는 법인·개인 일반과세자.
 * - 마감일이 주말·공휴일이면 다음 영업일로 밀리지만 공휴일 달력이 없어 날짜는 그대로 두고 화면 안내 문구로 알린다.
 */
export const VAT_FILING_KINDS = ['prelim1', 'final1', 'prelim2', 'final2'] as const
export type VatFilingKind = (typeof VAT_FILING_KINDS)[number]

/** 과세 연도 기준 신고 기간: 몇 년 뒤(`yearOffset`) 몇 월 1일~25일. */
const WINDOW: Record<VatFilingKind, { yearOffset: number; month: number }> = {
  prelim1: { yearOffset: 0, month: 4 },
  final1: { yearOffset: 0, month: 7 },
  prelim2: { yearOffset: 0, month: 10 },
  final2: { yearOffset: 1, month: 1 },
}
const LAST_DAY = 25

export type VatFiling = {
  kind: VatFilingKind
  /** 과세 연도(제목 "2026년 2기"의 연도). 2기 확정은 다음 해 1월에 신고한다. */
  taxYear: number
  /** 신고 시작·마감(한국 날짜 키, 양 끝 포함) */
  start: string
  end: string
}

const key = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

/** 날짜 키끼리의 날 수 차이(b - a). 키는 한국 날짜라 UTC로 계산한다. */
export function daysBetween(a: string, b: string): number {
  const toUtc = (value: string) => {
    const [year = 1970, month = 1, day = 1] = value.split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000)
}

/** 오늘 이후(오늘 마감 포함) 다가오는 신고 `count`개, 마감 순. 첫 항목이 다음 마감이다. */
export function upcomingVatFilings(today: string, count = VAT_FILING_KINDS.length): VatFiling[] {
  const thisYear = Number(today.slice(0, 4))
  const filings: VatFiling[] = []
  // 지난해 2기 확정(올해 1월)부터 내년치까지 만들면 어느 날이든 다가오는 4개가 들어 있다.
  for (let taxYear = thisYear - 1; taxYear <= thisYear + 1; taxYear += 1) {
    for (const kind of VAT_FILING_KINDS) {
      const { yearOffset, month } = WINDOW[kind]
      const year = taxYear + yearOffset
      filings.push({ kind, taxYear, start: key(year, month, 1), end: key(year, month, LAST_DAY) })
    }
  }
  return filings
    .filter((filing) => filing.end >= today)
    .sort((a, b) => a.end.localeCompare(b.end))
    .slice(0, count)
}
