import type { ReactNode } from 'react'

import { useT } from '@/shared/i18n'

import { Badge } from './badge'
import { Notice } from './notice'

/**
 * "예시 자료" 표시. 서버 계약 전 더미 값(`dummyResponse`)으로 그린 금액을 실제 금액으로 오해하지 않게 그 카드 이름 옆에 둔다.
 * 운영 빌드에는 더미 값이 없어(값 자리는 "-") 같은 자리에 "준비 중"을 둔다. 서버 값으로 바꾸면 이 표시도 함께 지운다.
 */
export function SampleBadge() {
  const t = useT()
  return <Badge>{t(import.meta.env.PROD ? 'common.notReady' : 'sample.badge')}</Badge>
}

/** 화면 전체가 더미 값일 때의 안내 상자. 운영 빌드에서는 예시 설명 대신 준비 중이라고 알린다. */
export function SampleNotice({ title, children }: { title: string; children: ReactNode }) {
  const t = useT()
  if (import.meta.env.PROD) return <Notice title={t('common.notReady')}>{t('common.notReadyBody')}</Notice>
  return (
    <Notice tone="warning" title={title}>
      {children}
    </Notice>
  )
}
