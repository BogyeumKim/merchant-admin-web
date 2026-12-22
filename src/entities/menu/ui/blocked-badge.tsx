import { Lock } from 'lucide-react'

import { Badge, type BadgeTone } from '@/shared/ui/badge'

import type { BlockedReason } from '../model/availability'

const TONE: Record<BlockedReason, BadgeTone> = {
  unavailable: 'neutral',
  suspended: 'warning',
  notApplicable: 'neutral',
  accountNotAllowed: 'neutral',
}

/**
 * 막힌 메뉴 배지. 이용 불가에는 자물쇠를 배지 안에 둔다(큰 글씨에서 행 아이콘이 숨어도 보이게).
 * 색만으로 뜻을 전하지 않도록 글자를 늘 넣는다.
 */
export function BlockedBadge({ reason, label }: { reason: BlockedReason; label: string }) {
  return (
    <Badge tone={TONE[reason]}>
      {(reason === 'notApplicable' || reason === 'accountNotAllowed') && <Lock aria-hidden />}
      {label}
    </Badge>
  )
}
