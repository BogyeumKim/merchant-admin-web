import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import {
  toScopeFilter,
  useMerchantScope,
  useSelectScope,
  type MerchantScope,
  type ScopeFilter,
  type ScopeSelection,
} from '@/entities/merchant'
import { SORT_ORDERS, type SortOrder } from '@/shared/api'
import {
  addDays,
  addMonths,
  PERIOD_PRESETS,
  periodRange,
  todayKey,
  type DateRange,
  type PeriodPreset,
} from '@/shared/lib/date'
import { useDebouncedValue } from '@/shared/lib/use-debounced-value'
import { useReplaceListSearch } from '@/shared/ui/list-detail'

import type { ListKind } from './list-kind'
import { formatStatuses, parseStatuses, searchQueryOf } from './list-params'
import { currentMonthKey, useRememberedMonth } from './month-store'

/**
 * 기간: 프리셋(오늘·7일·1개월·3개월), 직접 설정(양 끝 포함 한국 날짜 키), 또는 달(`YYYY-MM`, 월별 목록 `ListKind.monthly`만).
 */
export type Period =
  | { type: 'preset'; preset: PeriodPreset }
  | { type: 'custom'; from: string; to: string }
  | { type: 'month'; month: string }

/** 목록 조건(필터 시트의 초안과 적용값이 같은 모양). 상태는 빈 목록, 결제수단은 `undefined`면 전체. */
export type ListConditions = {
  period: Period
  /** 고른 상태(여러 개, 선택지 순서). 상태를 탭으로 고르는 목록은 0~1개. */
  statuses: string[]
  method: string | undefined
  min: number | null
  max: number | null
  /** 시각 정렬. 정렬을 고를 수 없는 종류(`sortable` 아님)는 늘 최신순. */
  sort: SortOrder
  /** 고른 범위. 메모리 store(`useSelectScope`) 값이고 URL에는 넣지 않는다. */
  scope: ScopeSelection | null
}

/** 종류의 기본 기간 프리셋(설정이 없으면 최근 7일). */
const defaultPreset = (kind: ListKind): PeriodPreset => kind.defaultPeriod ?? 'week'

/** 기본 기간: 월별 목록은 `month` 달, 그 밖은 기본 프리셋. */
const defaultPeriod = (monthly: boolean, preset: PeriodPreset, month: string): Period =>
  monthly ? { type: 'month', month } : { type: 'preset', preset }

/** 기본값: 종류의 기본 기간(월별이면 이번 달), 상태·결제수단 전체, 금액 없음, 범위 전체. [초기화]가 이 값으로 되돌린다. */
const defaultConditions = (kind: ListKind): ListConditions => ({
  period: defaultPeriod(kind.monthly ?? false, defaultPreset(kind), currentMonthKey()),
  statuses: [],
  method: undefined,
  min: null,
  max: null,
  sort: 'latest',
  scope: null,
})

/**
 * [초기화]·[조건 초기화]가 돌아갈 값. 상태를 탭으로 고르는 목록(`statusInTabs`)은 고른 탭을 남긴다:
 * 탭은 늘 보이는 화면 위치라 시트에서 지우면 사용자가 고르지 않은 탭으로 옮겨 간다.
 */
export const resetConditions = (kind: ListKind, current: ListConditions): ListConditions => ({
  ...defaultConditions(kind),
  statuses: kind.statusInTabs ? current.statuses : [],
})

/** 한 번에 조회할 수 있는 최대 길이(개월). 과거 날짜 자체는 막지 않는다(사용자 결정). */
const MAX_PERIOD_MONTHS = 3

/** `to`를 끝으로 하는 최대 기간의 시작일(3개월 = 3개월 전 다음 날). */
export const earliestFrom = (to: string) => addDays(addMonths(to, -MAX_PERIOD_MONTHS), 1)
/** `from`에서 시작하는 최대 기간의 끝(오늘보다 뒤면 오늘). */
export function latestTo(from: string, today: string): string {
  const limit = addDays(addMonths(from, MAX_PERIOD_MONTHS), -1)
  return limit < today ? limit : today
}

type PeriodError = 'txList.period.errorOrder' | 'txList.period.errorLength' | 'txList.period.errorFuture'

/** 직접 설정 기간 검사. 문제가 없으면 `undefined`. */
function customPeriodError({ from, to }: DateRange, today: string): PeriodError | undefined {
  if (to > today || from > today) return 'txList.period.errorFuture'
  if (from > to) return 'txList.period.errorOrder'
  if (from < earliestFrom(to)) return 'txList.period.errorLength'
  return undefined
}

/** 달의 첫날~마지막 날. 앞으로 올 입금 예정도 보이게 오늘에서 자르지 않는다. */
const monthBounds = (month: string): DateRange => {
  const from = `${month}-01`
  return { from, to: addDays(addMonths(from, 1), -1) }
}

export function periodToRange(period: Period): DateRange {
  if (period.type === 'preset') return periodRange(period.preset)
  if (period.type === 'month') return monthBounds(period.month)
  return { from: period.from, to: period.to }
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/
const isPreset = (value: string | null): value is PeriodPreset => PERIOD_PRESETS.some((preset) => preset === value)

/**
 * 주소의 기간. 월별 목록은 프리셋을 받지 않는다(시트에 없는 기간이라 고를 칸이 없다). 달은 주소에 두지 않으므로
 * 기간이 없으면 기본값(`fallback`, 월별이면 보던 달)이다.
 */
function parsePeriod(
  raw: string | null,
  from: string | null,
  to: string | null,
  fallback: Period,
  monthly: boolean,
): Period {
  if (!monthly && isPreset(raw)) return { type: 'preset', preset: raw }
  if (raw === 'custom' && from !== null && to !== null) {
    // 손으로 고친 주소·지난 날짜로 열린 주소는 기본값으로 돌린다(서버에 막힐 조건을 보내지 않게).
    if (DATE_KEY.test(from) && DATE_KEY.test(to) && !customPeriodError({ from, to }, todayKey())) {
      return { type: 'custom', from, to }
    }
  }
  return fallback
}

const AMOUNT = /^\d{1,12}$/
const parseAmount = (raw: string | null) => (raw !== null && AMOUNT.test(raw) ? Number(raw) : null)
const parseOption = (raw: string | null, options: readonly { value: string }[]) =>
  options.find((option) => option.value === raw)?.value

const sameScope = (a: ScopeSelection | null, b: ScopeSelection | null) =>
  a === b || (a !== null && b !== null && a.level === b.level && a.id === b.id)

/**
 * 기본값에서 바꾼 거르기 조건 수(기간은 늘 있고 정렬은 결과를 줄이지 않으므로 세지 않는다). 빈 상태 행동([조건 초기화])에 쓴다.
 * 탭으로 고른 상태(`statusInTabs`)는 세지 않는다: 초기화가 탭을 바꾸지 않는다(`resetConditions`).
 */
export function changedCount(kind: ListKind, conditions: ListConditions, selectable: boolean): number {
  return [
    selectable && conditions.scope !== null,
    !kind.statusInTabs && conditions.statuses.length > 0,
    conditions.method !== undefined,
    conditions.min !== null || conditions.max !== null,
  ].filter(Boolean).length
}

export type ListConditionsState = {
  conditions: ListConditions
  /** 조회에 쓰는 날짜 범위 */
  range: DateRange
  /** 목록 API에 넘기는 범위(고를 수 없는 계정이면 늘 `undefined`). */
  scopeFilter: ScopeFilter | undefined
  /** 범위 데이터. 아직 받지 못했으면 `undefined`. */
  merchantScope: MerchantScope | undefined
  /** 범위 응답을 기다리는 중(받지도 실패하지도 않음). 요약 줄 토큰 수가 응답에 달려 있어 그동안은 목록 틀 전체를 자리표시로 둔다. */
  scopePending: boolean
  apply: (next: ListConditions) => void
  /** 검색(`searchPlaceholder`가 있는 종류만). 조건과 달리 주소에 넣지 않고 화면 메모리에만 둔다. */
  search: ListSearch
}

export type ListSearch = {
  /** 검색칸에 보이는 글자 */
  text: string
  setText: (text: string) => void
  /**
   * 목록 요청에 넘기는 검색어(입력을 멈추고 300ms 뒤, 앞뒤 공백 제거). 비었거나 종류의 최소 길이(`searchLength`)보다 짧으면 `undefined`.
   */
  query: string | undefined
}

/**
 * 목록 화면 조건 상태. 기간·상태·결제수단·금액·정렬은 URL 쿼리(`period`, `from`, `to`, `status`, `method`, `min`, `max`, `sort`)에 둔다
 * (상태는 여러 개면 쉼표로 이은 한 값 `status=canceled,partiallyCanceled`):
 * 상세에 갔다 뒤로 와도(WebView 뒤로가기) 그대로다. 기본값인 항목은 주소에서 뺀다.
 * 월별 목록의 달은 주소에 넣지 않고 메모리(`useRememberedMonth`)에 둔다(주소에는 직접 설정 기간만 남는다).
 * 가맹점 범위는 URL에 넣지 않고(브리지 계약: 범위 id는 URL 금지) 메모리 store(`useScopeSelection`)를 쓴다.
 * 바꿀 때는 히스토리를 쌓지 않는다(replace): 뒤로가기가 조건 단계를 하나씩 되감지 않게.
 * 넓은 창 목록·상세에서는 묶음 표시를 이어 받고 열린 상세를 닫는다(`useReplaceListSearch`).
 */
export function useListConditions(kind: ListKind): ListConditionsState {
  const [params] = useSearchParams()
  const replaceSearch = useReplaceListSearch()
  const { scope: merchantScope, error: scopeError } = useMerchantScope()
  const selectScope = useSelectScope()
  const selected = merchantScope?.selected ?? null
  const [month, setMonth] = useRememberedMonth(kind.title)
  // 검색어는 개인정보(가맹점명·승인번호)일 수 있어 주소·저장소에 두지 않는다. 화면을 떠나면 사라진다(토스 검색과 같음).
  const [searchText, setSearchText] = useState('')
  // 규칙보다 짧은 글자는 요청하지 않는다(서버가 400으로 거절하는 길이). 칸 아래 안내는 검색 줄이 맡는다.
  const debouncedQuery = useDebouncedValue(searchQueryOf(searchText, kind.searchLength), 300)

  const periodParam = params.get('period')
  const fromParam = params.get('from')
  const toParam = params.get('to')
  // 날짜 범위는 기간 값이 바뀔 때만 다시 계산한다(쿼리 키가 렌더마다 흔들리지 않게).
  const monthly = kind.monthly ?? false
  const fallback = defaultPreset(kind)
  const period = useMemo(
    () => parsePeriod(periodParam, fromParam, toParam, defaultPeriod(monthly, fallback, month), monthly),
    [periodParam, fromParam, toParam, monthly, fallback, month],
  )
  const range = useMemo(() => periodToRange(period), [period])

  const conditions: ListConditions = {
    period,
    // 탭으로 고르는 상태는 탭 하나만 켜질 수 있어 한 개까지만 읽는다.
    statuses: parseStatuses(params.get('status'), kind.statuses, kind.statusInTabs ? 1 : kind.statuses.length),
    method: parseOption(params.get('method'), kind.methods),
    // 금액 조건을 받지 않는 목록은 주소에 금액이 남아 있어도 읽지 않는다(시트에 지울 칸이 없는 조건이 되지 않게).
    min: kind.amountRange ? parseAmount(params.get('min')) : null,
    max: kind.amountRange ? parseAmount(params.get('max')) : null,
    sort: kind.sortable ? (SORT_ORDERS.find((value) => value === params.get('sort')) ?? 'latest') : 'latest',
    scope: selected,
  }

  const apply = (next: ListConditions) => {
    const result = new URLSearchParams(params)
    for (const key of ['period', 'from', 'to', 'status', 'method', 'min', 'max', 'sort']) result.delete(key)
    if (next.period.type === 'custom') {
      result.set('period', 'custom')
      result.set('from', next.period.from)
      result.set('to', next.period.to)
    } else if (next.period.type === 'month') {
      setMonth(next.period.month)
    } else if (next.period.preset !== fallback) {
      result.set('period', next.period.preset)
    }
    const status = formatStatuses(next.statuses)
    if (status !== undefined) result.set('status', status)
    if (next.method !== undefined) result.set('method', next.method)
    if (next.min !== null) result.set('min', String(next.min))
    if (next.max !== null) result.set('max', String(next.max))
    if (next.sort !== 'latest') result.set('sort', next.sort)
    const search = result.toString()
    replaceSearch(search ? `?${search}` : '')
    if (!sameScope(next.scope, selected)) selectScope(next.scope)
  }

  return {
    conditions,
    range,
    scopeFilter: toScopeFilter(selected),
    merchantScope,
    scopePending: merchantScope === undefined && !scopeError,
    apply,
    search: { text: searchText, setText: setSearchText, query: debouncedQuery },
  }
}
