import { knownPaymentTypes, PAY_TYPE_LABEL_KEY, useAccountScopeData } from '@/entities/merchant'
import { useT } from '@/shared/i18n'

import type { BlockedReason } from './availability'

/**
 * 막힌 이유 문구 한 곳(메뉴 행·이유 시트·직접 연 화면 안내가 같이 쓴다). 사실만 쓴다.
 * - badge: "미사용" / "이용 정지" / "이용 불가"
 *   계정 권한으로 막힌 것(`accountNotAllowed`)도 배지는 "이용 불가"이고 이유만 다르다.
 * - reason: 행 부제 줄 이유(이용 불가는 없음)
 * - body: 시트·안내 본문. 이용 불가는 범위의 결제 유형으로 "단말기 가맹점은 쓸 수 없어요."
 */
export function useBlockedText() {
  const t = useT()
  const { data } = useAccountScopeData()
  const typeLabels = knownPaymentTypes(data?.paymentTypes ?? []).map((code) => t(PAY_TYPE_LABEL_KEY[code]))

  return {
    badge: (reason: BlockedReason) => t(`unavailable.${reason}.badge`),
    reason: (reason: BlockedReason) => (reason === 'notApplicable' ? undefined : t(`unavailable.${reason}.reason`)),
    body: (reason: BlockedReason) => {
      if (reason !== 'notApplicable') return t(`unavailable.${reason}.body`)
      return typeLabels.length > 0
        ? t('unavailable.notApplicable.body', { types: typeLabels.join(t('paymentType.separator')) })
        : t('unavailable.notApplicable.bodyGeneric')
    },
  }
}
