import { createSeededRandom } from '@/shared/api'
import { todayKey } from '@/shared/lib/date'

/**
 * 계정 전체의 날짜별 매출(승인 - 취소, 원) 더미. 매출 리포트·거래 내역·정산 더미가 모두 이 값 하나에서 나온다
 * (리포트 합계, 거래 목록의 날짜 묶음 합계, 정산 매출이 서로 어긋나지 않게). 서버 API가 생기면 이 파일을 지운다.
 *
 * 앱 홈 더미와 같은 숫자가 나오도록 최근 12일은 "오늘로부터 며칠 전"으로 고정한다. 금요일인 2026-12-04에 열면:
 * - 오늘(금) 1,250,000 · 이번 주(월 11/30~금 12/4) 4,350,000 · 이번 달(12/1~12/4) 3,700,000
 * - 지난주 같은 기간(월 11/23~금 11/27) 3,595,000 → 이번 주가 21% 많다
 * - 최근 7일(11/28~12/4) 5,950,000
 * 다른 날에 열어도 같은 칸(오늘, 어제 …)에 같은 값이 놓인다. 요일이 달라지면 주 합계는 달라지지만 크기는 그대로다.
 * 그보다 오래된 날은 날짜로 시드를 정한 난수(`createSeededRandom`)라 언제 열어도 같은 날은 같은 값이다.
 */

/** 오늘로부터 며칠 전(0 = 오늘) → 매출. 위 주석의 기준일(금요일) 요일을 같이 적었다. */
const HOME_ALIGNED_SALES: ReadonlyMap<number, number> = new Map([
  [-11, 600_000], // 월
  [-10, 640_000], // 화
  [-9, 690_000], // 수
  [-8, 720_000], // 목
  [-7, 945_000], // 금
  [-6, 900_000], // 토
  [-5, 700_000], // 일
  [-4, 650_000], // 월
  [-3, 690_000], // 화
  [-2, 650_000], // 수
  [-1, 1_110_000], // 목
  [0, 1_250_000], // 금(오늘)
])

const DAY_SEED = 20261204
/** 고정 구간 밖 보통 하루 매출. 고정 구간(평균 약 79만)과 같은 크기. */
const BASE_DAILY = 720_000
/** 월~일 상대 크기(금·토가 높은 음식점형). */
const WEEKDAY_FACTOR = [0.86, 0.9, 0.95, 1, 1.28, 1.2, 0.95] as const

const dayNumber = (dateKey: string) => Math.round(new Date(`${dateKey}T00:00:00Z`).getTime() / 86_400_000)
/** 월요일 0 ~ 일요일 6. */
const mondayIndexOf = (dateKey: string) => (new Date(`${dateKey}T00:00:00Z`).getUTCDay() + 6) % 7

/** 그날 계정 전체 매출(원, 1,000원 단위). 오늘 뒤는 0. */
export function dummyAccountDailySales(dateKey: string, today: string = todayKey()): number {
  const offset = dayNumber(dateKey) - dayNumber(today)
  if (offset > 0) return 0
  const fixed = HOME_ALIGNED_SALES.get(offset)
  if (fixed !== undefined) return fixed
  const random = createSeededRandom(DAY_SEED + dayNumber(dateKey))
  const factor = (WEEKDAY_FACTOR[mondayIndexOf(dateKey)] ?? 1) * (0.9 + 0.2 * random.next())
  return Math.round((BASE_DAILY * factor) / 1000) * 1000
}

/**
 * `total`을 비율(`weights`)대로 `unit` 단위로 나누고, 반올림 나머지는 가장 큰 몫에 몰아 합이 정확히 `total`이 되게 한다.
 * 시간대·가맹점·거래 건으로 나눈 값의 합이 날짜 합계와 늘 같아야 해서 더미들이 함께 쓴다.
 */
export function splitDummyAmount(total: number, weights: readonly number[], unit = 100): number[] {
  const sum = weights.reduce((acc, weight) => acc + weight, 0)
  if (sum <= 0) return weights.map(() => 0)
  const parts = weights.map((weight) => Math.round((total * weight) / sum / unit) * unit)
  const rest = total - parts.reduce((acc, part) => acc + part, 0)
  const largest = parts.reduce((best, part, index) => (part > (parts[best] ?? 0) ? index : best), 0)
  parts[largest] = (parts[largest] ?? 0) + rest
  return parts
}
