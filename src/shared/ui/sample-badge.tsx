import { useT } from '@/shared/i18n'

import { Badge } from './badge'

/**
 * "예시 자료" 표시. 서버 계약 전 더미 값(`dummyResponse`)으로 그린 금액을 실제 금액으로 오해하지 않게 그 카드 이름 옆에 둔다.
 * 서버 값으로 바꾸면 이 표시도 함께 지운다.
 */
export function SampleBadge() {
  const t = useT()
  return <Badge>{t('sample.badge')}</Badge>
}
