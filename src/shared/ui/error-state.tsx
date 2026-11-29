import { CircleAlert } from 'lucide-react'

import type { ApiError } from '@/shared/api'
import { useT, type MessageKey } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'

const MESSAGE_BY_CODE: Partial<Record<ApiError['code'], MessageKey>> = {
  FORBIDDEN: 'error.FORBIDDEN',
  NETWORK_ERROR: 'error.NETWORK_ERROR',
  TIMEOUT: 'error.TIMEOUT',
  SESSION_STORE_UNAVAILABLE: 'error.SESSION_STORE_UNAVAILABLE',
}

/** 조회 실패 화면. 서버 `message`는 쓰지 않고 `code`로 번역한다. 403 FORBIDDEN도 로그아웃 없이 여기서 끝난다. */
export function ErrorState({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  const t = useT()
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-gutter py-12 text-center">
      <CircleAlert className="size-8 text-muted-foreground" aria-hidden />
      <p className="font-semibold">{t('error.title')}</p>
      <p className="text-sm text-muted-foreground">{t(MESSAGE_BY_CODE[error.code] ?? 'error.UNKNOWN')}</p>
      {onRetry && error.code !== 'FORBIDDEN' && (
        <Button variant="outline" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  )
}
