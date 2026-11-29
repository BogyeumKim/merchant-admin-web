import { useEffect } from 'react'
import { isRouteErrorResponse, useRouteError } from 'react-router'

import { useT } from '@/shared/i18n'
import { reportError } from '@/shared/lib/report-error'
import { Button } from '@/shared/ui/button'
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

  return (
    <Page className="flex min-h-dvh flex-col items-center justify-center gap-4 px-gutter text-center">
      <p className="text-lg font-semibold">{notFound ? t('error.notFound') : t('error.UNKNOWN')}</p>
      {!notFound && (
        <Button variant="outline" onClick={() => window.location.reload()}>
          {t('common.retry')}
        </Button>
      )}
    </Page>
  )
}
