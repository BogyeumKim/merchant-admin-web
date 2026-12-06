import { CircleAlert } from 'lucide-react'

import type { ApiError } from '@/shared/api'
import { useT, type MessageKey } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'

const MESSAGE_BY_CODE: Partial<Record<ApiError['code'], MessageKey>> = {
  FORBIDDEN: 'error.FORBIDDEN',
  NETWORK_ERROR: 'error.NETWORK_ERROR',
  TIMEOUT: 'error.TIMEOUT',
  SESSION_STORE_UNAVAILABLE: 'error.SESSION_STORE_UNAVAILABLE',
  MERCHANT_NOT_FOUND: 'error.MERCHANT_NOT_FOUND',
  MERCHANT_FEATURE_UNAVAILABLE: 'error.MERCHANT_FEATURE_UNAVAILABLE',
}

/**
 * 이전 구현(2026-12-07 공용 UI에서 뺌). 지금 화면은 실패해도 배치를 두고 값 자리 "-" + `RefreshStatus`로 알린다.
 * *.legacy-* 화면들이 컴파일되도록만 남긴다(새 코드는 import하지 않는다).
 * 조회 실패 화면. 서버 `message`는 쓰지 않고 `code`로 번역한다. 403 FORBIDDEN도 로그아웃 없이 여기서 끝난다.
 * 화면 전체 실패는 그대로, 카드 하나의 실패는 `<Card><ErrorState … /></Card>`로 감싼다.
 */
export function ErrorState({
  error,
  onRetry,
  className,
}: {
  error: ApiError
  onRetry?: () => void
  className?: string
}) {
  const t = useT()
  return (
    <div role="alert" className={className}>
      <EmptyState
        icon={CircleAlert}
        title={t('error.title')}
        description={t(MESSAGE_BY_CODE[error.code] ?? 'error.UNKNOWN')}
        action={
          onRetry &&
          error.code !== 'FORBIDDEN' && (
            <Button variant="tonal" onClick={onRetry}>
              {t('common.retry')}
            </Button>
          )
        }
      />
    </div>
  )
}
