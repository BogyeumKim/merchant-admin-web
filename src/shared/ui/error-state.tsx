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

/**
 * 불러오지 못한 값 자리: 보이는 글자는 "-", 스크린리더는 "불러오지 못함"으로 읽는다.
 * 데이터 화면은 실패해도 배치를 바꾸지 않고 값 자리만 이것으로 두며, 실패 알림은 `RefreshStatus` 줄이 맡는다.
 */
export function MissingValue() {
  const t = useT()
  return (
    <>
      <span aria-hidden>-</span>
      <span className="sr-only">{t('common.unavailable')}</span>
    </>
  )
}
