import { useMemo } from 'react'
import { useSearchParams } from 'react-router'

import { PERIOD_PRESETS, periodRange, type DateRange, type PeriodPreset } from '@/shared/lib/date'

/**
 * 거래 탭 목록 세 개(거래내역·실패·취소 요청)가 같이 쓰는 필터 상태. URL 쿼리에 둔다:
 * 상세에 갔다가 뒤로 와도(WebView 뒤로가기) 필터가 그대로 남는다.
 * - `period`: 기간 프리셋(기본 1주, 기본값이면 URL에서 뺀다)
 * - `merchant`: 가맹점 id(없으면 전체). 그룹 계정 가맹점 선택기가 바뀌어도 이 값 하나만 주고받는다.
 * - 그 밖의 필드(`method`, `status` …): 화면마다 허용 값 목록을 넘기고, 목록에 없는 값은 무시한다.
 * 필터를 바꿀 때는 히스토리를 쌓지 않는다(replace): 뒤로가기가 필터 단계를 하나씩 되감지 않게.
 */
export const DEFAULT_PERIOD: PeriodPreset = 'week'

type FieldSpec = Record<string, readonly string[]>

export type ListFilterValues<F extends FieldSpec> = { [K in keyof F]: F[K][number] | undefined }

export type ListFilterUpdate<F extends FieldSpec> = {
  period?: PeriodPreset
  /** `null`이면 전체 */
  merchantId?: string | null
  values?: Partial<Record<keyof F, string | undefined>>
}

export type ListFilterState<F extends FieldSpec> = {
  period: PeriodPreset
  range: DateRange
  merchantId: string | undefined
  values: ListFilterValues<F>
  /** 시트 안 필터 중 걸린 개수(기간·가맹점 제외) */
  activeCount: number
  update: (next: ListFilterUpdate<F>) => void
  /** 시트 필터와 가맹점을 모두 푼다(기간은 둔다). */
  reset: () => void
}

const isPeriod = (value: string | null): value is PeriodPreset => PERIOD_PRESETS.some((preset) => preset === value)
const MERCHANT_ID = /^[\w-]{1,64}$/

export function useListFilters<F extends FieldSpec>(fields: F): ListFilterState<F> {
  const [params, setParams] = useSearchParams()
  const keys = Object.keys(fields) as (keyof F & string)[]

  const periodParam = params.get('period')
  const period = isPeriod(periodParam) ? periodParam : DEFAULT_PERIOD
  const merchantParam = params.get('merchant')
  const merchantId = merchantParam !== null && MERCHANT_ID.test(merchantParam) ? merchantParam : undefined

  // 렌더마다 새 객체지만 쿼리 키는 값으로 비교하므로 다시 요청하지 않는다.
  const parsed: Partial<Record<keyof F, string>> = {}
  for (const key of keys) {
    const raw = params.get(key)
    if (raw !== null && fields[key]?.includes(raw)) parsed[key] = raw
  }
  const values = parsed as ListFilterValues<F>

  const range = useMemo(() => periodRange(period), [period])

  const update = (next: ListFilterUpdate<F>) => {
    setParams(
      (prev) => {
        const result = new URLSearchParams(prev)
        if (next.period !== undefined) {
          if (next.period === DEFAULT_PERIOD) result.delete('period')
          else result.set('period', next.period)
        }
        if (next.merchantId !== undefined) {
          if (next.merchantId === null) result.delete('merchant')
          else result.set('merchant', next.merchantId)
        }
        for (const key of keys) {
          if (!next.values || !(key in next.values)) continue
          const value = next.values[key]
          if (value === undefined) result.delete(key)
          else result.set(key, value)
        }
        return result
      },
      { replace: true },
    )
  }

  return {
    period,
    range,
    merchantId,
    values,
    activeCount: keys.filter((key) => values[key] !== undefined).length,
    update,
    reset: () =>
      update({
        merchantId: null,
        values: Object.fromEntries(keys.map((key) => [key, undefined])) as Partial<Record<keyof F, undefined>>,
      }),
  }
}
