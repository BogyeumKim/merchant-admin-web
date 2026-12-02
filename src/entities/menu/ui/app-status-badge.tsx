import { Lock } from 'lucide-react'

import { useT } from '@/shared/i18n'
import { Badge, type BadgeTone } from '@/shared/ui/badge'

import type { AppStatus } from '../model/app-status'

/** 사용 중은 완료, 다시 등록은 손볼 일, 안 함·쓸 수 없음은 비활성(막힌 메뉴 "이용 불가"와 같은 모양). */
const BIOMETRIC_TONE: Record<AppStatus['value'], BadgeTone> = {
  on: 'success',
  off: 'neutral',
  reenroll: 'warning',
  unavailable: 'neutral',
}

/** 메뉴 행 부제 줄의 앱 상태 배지. 색만으로 뜻을 전하지 않도록 글자를 늘 넣는다. */
export function AppStatusBadge({ status }: { status: AppStatus }) {
  const t = useT()
  return (
    <Badge tone={BIOMETRIC_TONE[status.value]}>
      {status.value === 'unavailable' && <Lock aria-hidden />}
      {t(`menu.biometricStatus.${status.value}`)}
    </Badge>
  )
}
