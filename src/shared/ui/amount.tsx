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
  className?: string
}

/** 원화 금액. 숫자 폭은 고정(tabular-nums). 크기·굵기는 감싸는 쪽이 정한다. */
export function Amount({ value, canceled = false, signed = false, hideable = true, className }: AmountProps) {
  const t = useT()
  const locale = useLocale()
  const hidden = useHideAmounts() && hideable

  if (hidden) {
    return (
      <span className={cn('tabular-nums', className)}>
        <span aria-hidden>{t('amount.hidden')}</span>
        <span className="sr-only">{t('amount.hiddenLabel')}</span>
      </span>
    )
  }

  const text = `${signed && value > 0 ? '+' : ''}${formatWon(value, locale)}`
  return (
    // nowrap: 한글 "원" 앞에서 줄이 바뀌어 "144,900 / 원"으로 끊기지 않게 한다(큰 글씨에서 생김).
    <span className={cn('whitespace-nowrap tabular-nums', canceled && 'text-muted-foreground line-through', className)}>
      {text}
      {canceled && <span className="sr-only">, {t('amount.canceled')}</span>}
    </span>
  )
}
