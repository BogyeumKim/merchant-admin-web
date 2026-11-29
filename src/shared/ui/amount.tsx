import { useT } from '@/shared/i18n'
import { formatWon } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useHideAmounts, useLocale } from '@/shared/model/prefs-store'

type AmountProps = {
  /** 원 단위 정수. 환불·차감은 음수로 넘긴다("-12,000원"). */
  value: number
  /** 취소된 거래: 회색 + 취소선, 스크린리더에는 "취소됨"을 덧붙인다. 부호는 바꾸지 않는다. */
  canceled?: boolean
  /** 양수에 "+"를 붙인다(입금·정산 증감). */
  signed?: boolean
  /** 앱의 "금액 숨기기"(prefs.hideAmounts)를 따르지 않을 때만 false. 기본 true. */
  hideable?: boolean
  /**
   * `inherit`(기본): 크기·굵기는 감싸는 쪽이 정한다.
   * `hero`: 카드 맨 위 큰 금액(28, 굵게, 한 줄 블록). 줄바꿈하지 않으므로 큰 글씨(175%)에서 화면 폭을 넘지 않게
   * 3xl 토큰을 화면 폭 9%로 묶는다(`text-[length:min(var(--text-3xl),9vw)]`). 감싸는 `<p>` 없이 그대로 둔다.
   */
  size?: 'inherit' | 'hero'
  className?: string
}

const HERO_CLASS = 'block text-3xl text-[length:min(var(--text-3xl),9vw)] font-bold tracking-tight'

/**
 * tailwind-merge는 `text-3xl`과 `text-[length:…]`을 같은 글자 크기로 보고 앞의 것을 지운다. 그러면 `text-3xl`의 줄 높이도
 * 사라지므로 크기 클래스는 `cn` 밖에서 붙인다.
 */
const withSize = (size: AmountProps['size'], classes: string) =>
  size === 'hero' ? `${HERO_CLASS} ${classes}` : classes

/** 원화 금액. 숫자 폭은 고정(tabular-nums). */
export function Amount({
  value,
  canceled = false,
  signed = false,
  hideable = true,
  size = 'inherit',
  className,
}: AmountProps) {
  const t = useT()
  const locale = useLocale()
  const hidden = useHideAmounts() && hideable

  if (hidden) {
    return (
      <span className={withSize(size, cn('tabular-nums', className))}>
        <span aria-hidden>{t('amount.hidden')}</span>
        <span className="sr-only">{t('amount.hiddenLabel')}</span>
      </span>
    )
  }

  const text = `${signed && value > 0 ? '+' : ''}${formatWon(value, locale)}`
  return (
    // nowrap: 한글 "원" 앞에서 줄이 바뀌어 "144,900 / 원"으로 끊기지 않게 한다(큰 글씨에서 생김).
    <span
      className={withSize(
        size,
        cn('whitespace-nowrap tabular-nums', canceled && 'text-muted-foreground line-through', className),
      )}
    >
      {text}
      {canceled && <span className="sr-only">, {t('amount.canceled')}</span>}
    </span>
  )
}
