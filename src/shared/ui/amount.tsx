import type { ReactNode } from 'react'

import { useT } from '@/shared/i18n'
import { formatWon } from '@/shared/lib/format'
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
   * `hero`: 카드 맨 위 큰 금액(28, 굵게, 한 줄 블록). 줄바꿈하지 않고 칸 폭에 맞춰 줄어든다(아래 `heroFontSize`).
   * 감싸는 `<p>` 없이 그대로 둔다.
   */
  size?: 'inherit' | 'hero'
  className?: string
}

/**
 * hero 금액 글자 폭(em, 굵게·tracking-tight 실측: SF 숫자·부호 0.62, 쉼표 0.22, "원"·"₩"·"•" 0.84~0.93).
 * 넉넉히 잡아(숫자 0.64, 쉼표 0.26, 그 밖 1) Roboto(숫자 0.56)처럼 더 좁은 글꼴에서도 넘치지 않게 한다.
 */
function heroWidthEm(text: string): number {
  let em = 0
  for (const char of text) em += /[0-9+\u2212-]/.test(char) ? 0.64 : char === ',' || char === '.' ? 0.26 : 1
  return Math.max(em, 1)
}

/**
 * hero 글자 크기: `min(3xl 토큰, 칸 폭 ÷ 금액 글자 폭)`. 칸 폭은 컨테이너 단위(cqi, 감싸는 `@container` = 카드 안쪽 폭)로 잰다.
 * 이전 상한 `min(3xl, 9vw)`는 금액 길이·카드 여백을 모르고 화면 폭만 봤다: 큰 글씨(200%)에서는 3xl(56px)이 늘 9vw(360px에서 32px)에
 * 묶여 본문(32px)과 같은 크기가 됐고, 8자리 금액은 오히려 카드 밖으로 넘쳤다. 금액마다 들어가는 가장 큰 크기를 쓰면
 * 보통 금액은 본문보다 크게 남아 라벨·본문 위 위계를 지키고, 아주 긴 금액도 넘치지 않는다.
 * 100% 글자에서는 늘 3xl(28)이다(칸이 충분히 넓다).
 */
const heroFontSize = (text: string) => `min(var(--text-3xl), ${(100 / heroWidthEm(text)).toFixed(2)}cqi)`

/** 줄 높이는 글자 크기 비율(1.3 = 100%에서 3xl의 36px 줄 높이와 거의 같음): 글자가 칸에 맞춰 줄어도 위아래가 비지 않게. */
const HERO_TEXT_CLASS = 'block font-bold leading-[1.3] tracking-tight whitespace-nowrap'

/**
 * 부호: 음수·취소는 "−"(U+2212, 숫자 폭과 같은 빼기 기호. 하이픈은 너무 짧아 금액 앞에서 잘 안 보인다),
 * `signed`면 양수에 "+". 0에는 부호를 붙이지 않는다.
 */
function signOf(value: number, canceled: boolean, signed: boolean): string {
  if (value === 0) return ''
  if (value < 0 || canceled) return '\u2212'
  return signed ? '+' : ''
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

  // hero는 바깥이 칸 폭을 재는 컨테이너(`@container`, 블록 전체 폭), 안쪽이 그 폭에 맞춘 글자다.
  const frame = (text: string, innerClass: string, children: ReactNode) =>
    size === 'hero' ? (
      <span className={cn('@container block w-full', className)}>
        <span className={cn(HERO_TEXT_CLASS, innerClass)} style={{ fontSize: heroFontSize(text) }}>
          {children}
        </span>
      </span>
    ) : (
      <span className={cn(innerClass, className)}>{children}</span>
    )

  if (unavailable || value === undefined) return frame('-', '', <ValueUnavailable />)

  if (hidden) {
    return frame(
      t('amount.hidden'),
      'tabular-nums',
      <>
        <span aria-hidden>{t('amount.hidden')}</span>
        <span className="sr-only">{t('amount.hiddenLabel')}</span>
      </>,
    )
  }

  const text = `${signOf(value, canceled, signed)}${formatWon(Math.abs(value), locale)}`
  // nowrap: 한글 "원" 앞에서 줄이 바뀌어 "144,900 / 원"으로 끊기지 않게 한다(큰 글씨에서 생김).
  return frame(
    text,
    cn('whitespace-nowrap tabular-nums', canceled && 'text-muted-foreground'),
    <>
      {text}
      {canceled && <span className="sr-only">, {t('amount.canceled')}</span>}
    </>,
  )
}
