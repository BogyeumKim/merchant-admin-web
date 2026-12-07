import { useEffect } from 'react'
import { CircleAlert, SearchX } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router'

import { useT } from '@/shared/i18n'
import { reportError } from '@/shared/lib/report-error'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'
import { Page } from '@/shared/ui/page'

/** 라우트 렌더 오류·없는 경로. 오류 내용은 앱에 보내지 않고 코드만 보고한다. */
export function RouteErrorPage() {
  const error = useRouteError()
  return <ErrorScreen notFound={isRouteErrorResponse(error) && error.status === 404} />
}

/** 라우트 표에 없는 경로(`*`). */
export function NotFoundPage() {
  return <ErrorScreen notFound />
}

function ErrorScreen({ notFound }: { notFound: boolean }) {
  const t = useT()

  useEffect(() => {
    if (!notFound) reportError('RENDER_ERROR')
  }, [notFound])

  // 다른 빈·막힘 안내(EmptyState, 앱에서 열어 주세요 화면)와 같은 모양: 회색 아이콘 + 굵은 한 줄(+ 다시 시도 tonal).
  return (
    <Page className="justify-center px-gutter">
      <EmptyState
        icon={notFound ? SearchX : CircleAlert}
        title={notFound ? t('error.notFound') : t('error.UNKNOWN')}
        action={
          !notFound && (
            <Button variant="tonal" onClick={() => window.location.reload()}>
              {t('common.retry')}
            </Button>
          )
        }
      />
    </Page>
  )
}
