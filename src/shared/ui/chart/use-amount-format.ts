import { useT } from '@/shared/i18n'
import { formatCompactNumber, formatWon } from '@/shared/lib/format'
import { useHideAmounts, useLocale } from '@/shared/model/prefs-store'

import type { ChartFormat } from './plot-frame'

/**
 * 금액 차트의 글자. 앱의 "금액 숨기기"(`prefs.hideAmounts`)면 값·축·표의 금액을 모두 가린다(`Amount`와 같은 규칙):
 * 축 눈금만 남겨도 금액 크기가 드러난다. 그림도 `hidden`이면 모두 같은 높이의 중립색이다(높이 차이로 크기를 짐작하지 못하게).
 */
export function useAmountFormat(): ChartFormat {
  const t = useT()
  const locale = useLocale()
  const hidden = useHideAmounts()
  if (hidden) return { hidden, value: () => t('amount.hidden'), axis: () => '' }
  return {
    hidden,
    value: (value) => (value === null ? '-' : formatWon(value, locale)),
    axis: (value) => formatCompactNumber(value, locale),
  }
}
