import type { ReactNode } from 'react'

import { useT } from '@/shared/i18n'
import { formatPercent, formatWon } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useHideAmounts, useLocale } from '@/shared/model/prefs-store'

import { ValueUnavailable } from './value-unavailable'

/**
 * 값이 있으면 `value`, 불러오지 못했으면 `unavailable`(값 없이). 둘 중 하나만 넘긴다.
 * `unavailable`: 화면 배치는 그대로 두고 금액 자리만 "-"로 채운다(스크린리더 "불러오지 못함", `ValueUnavailable`).
 * 금액 숨김보다 먼저 본다(숨길 값이 없다).
 */
type AmountValue =
  | {
      /** 원 단위 정수. 환불·차감은 음수로 넘긴다("−12,000원"). */
      value: number
      unavailable?: false
    }
  | { value?: undefined; unavailable: true }

type AmountProps = AmountValue & {
  /**
   * 취소된 거래: 금액 앞에 "−"를 붙이고 회색으로 둔다(양수로 넘겨도 된다). 스크린리더에는 "취소됨"을 덧붙인다.
   * 색만으로는 알리지 않는다: 빨강은 브랜드·오류와 겹치므로 쓰지 않고, 줄의 회색 보조 값이나 배지로 "취소" 라벨을 같이 둔다.
   */
  canceled?: boolean
  /** 양수에 "+"를 붙인다(입금·정산 증감). */
  signed?: boolean
  /** 앱의 "금액 숨기기"(prefs.hideAmounts)를 따르지 않을 때만 false. 기본 true. */
  hideable?: boolean
  /**
   * `inherit`(기본): 크기·굵기는 감싸는 쪽이 정한다.
   * `hero`: 카드 맨 위 큰 금액(28, 굵게, 블록). 칸을 넘으면 다음 줄로 넘긴다(아래 `HERO_TEXT_CLASS`).
   * 감싸는 `<p>` 없이 그대로 둔다.
   */
  size?: 'inherit' | 'hero'
  className?: string
}

/**
 * hero 글자: 늘 3xl(28, 큰 글씨면 앱 배율만큼 커짐) 굵게. 칸 폭을 넘으면 줄 끝에서 그냥 다음 줄로 넘긴다
 * (`wrap-anywhere`, "2,000,000,00 / 0,000원"). 토스도 큰 글씨에서 금액을 줄여 맞추지 않고 다음 줄로 넘긴다(사용자 지시 2026-12-07).
 * 글자를 칸에 맞춰 줄이면 큰 글씨에서 라벨·본문과 크기가 같아져 위계가 무너지고, 카드 여백도 건드릴 필요가 없다.
 * 칸 안에 들어가면 줄바꿈은 생기지 않는다(넘칠 때만 끊는다).
 */
const HERO_TEXT_CLASS = 'block text-3xl leading-tight font-bold tracking-tight wrap-anywhere'

/**
 * 부호: 음수·취소는 "−"(U+2212, 숫자 폭과 같은 빼기 기호. 하이픈은 너무 짧아 금액 앞에서 잘 안 보인다),
 * `signed`면 양수에 "+". 0에는 부호를 붙이지 않는다.
 */
function signOf(value: number, canceled: boolean, signed: boolean): string {
  if (value === 0) return ''
  if (value < 0 || canceled) return '\u2212'
  return signed ? '+' : ''
}

/** 금액에서 나온 비율(증감률·몫). 금액 숨김이면 함께 가린다: 비율만 보여도 매출 크기를 짐작할 수 있다. */
export function Percent({ value }: { value: number }) {
  const t = useT()
  const locale = useLocale()
  if (!useHideAmounts()) return <span className="whitespace-nowrap">{formatPercent(value, locale)}</span>
  return (
    <>
      <span aria-hidden>{t('amount.hiddenPercent')}</span>
      <span className="sr-only">{t('amount.hiddenPercentLabel')}</span>
    </>
  )
}

/** 원화 금액. 숫자 폭은 고정(tabular-nums). */
export function Amount({
  value,
  unavailable = false,
  canceled = false,
  signed = false,
  hideable = true,
  size = 'inherit',
  className,
}: AmountProps) {
  const t = useT()
  const locale = useLocale()
  const hidden = useHideAmounts() && hideable

  const frame = (innerClass: string, children: ReactNode) => (
    <span className={cn(size === 'hero' ? HERO_TEXT_CLASS : undefined, innerClass, className)}>{children}</span>
  )

  if (unavailable || value === undefined) return frame('', <ValueUnavailable />)

  if (hidden) {
    return frame(
      'tabular-nums',
      <>
        <span aria-hidden>{t('amount.hidden')}</span>
        <span className="sr-only">{t('amount.hiddenLabel')}</span>
      </>,
    )
  }

  const text = `${signOf(value, canceled, signed)}${formatWon(Math.abs(value), locale)}`
  // 보통 크기는 nowrap: 목록 값 칸이 좁아져도 "144,900 / 원"으로 끊기지 않게 한다. hero는 넘치면 다음 줄로 넘긴다(위).
  return frame(
    cn(size === 'hero' ? undefined : 'whitespace-nowrap', 'tabular-nums', canceled && 'text-muted-foreground'),
    <>
      {text}
      {canceled && <span className="sr-only">, {t('amount.canceled')}</span>}
    </>,
  )
}
