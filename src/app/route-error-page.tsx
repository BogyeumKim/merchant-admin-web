import { useEffect } from 'react'
import { isRouteErrorResponse, useRouteError } from 'react-router'

import { useT } from '@/shared/i18n'
import { isChunkLoadError, reportError } from '@/shared/lib/report-error'
import { Button } from '@/shared/ui/button'
import { arrowSyncIcon, magnifyingGlassIcon, warningIcon } from '@/shared/ui/color-icons'
import { EmptyState } from '@/shared/ui/empty-state'
import { Page } from '@/shared/ui/page'

type ErrorKind = 'notFound' | 'newVersion' | 'unknown'

/** 라우트 렌더 오류·없는 경로. 오류 내용은 앱에 보내지 않고 코드만 보고한다. */
export function RouteErrorPage() {
  const error = useRouteError()
  const kind: ErrorKind =
    isRouteErrorResponse(error) && error.status === 404
      ? 'notFound'
      : isChunkLoadError(error)
        ? 'newVersion'
        : 'unknown'
  return <ErrorScreen kind={kind} />
}

/** 라우트 표에 없는 경로(`*`). */
export function NotFoundPage() {
  return <ErrorScreen kind="notFound" />
}

/**
 * 배포 뒤 오래 열려 있던 WebView가 옛 화면 파일을 못 받으면(`newVersion`) 오류 대신 새 버전 안내를 보이고,
 * 누르면 다시 불러와 새 버전을 연다. 자동으로 다시 불러오지 않는다(되풀이 방지 장치 없이 단순하게, 사용자 결정 2026-12-20).
 */
function ErrorScreen({ kind }: { kind: ErrorKind }) {
  const t = useT()

  useEffect(() => {
    if (kind === 'unknown') reportError('RENDER_ERROR')
    if (kind === 'newVersion') reportError('CHUNK_LOAD_ERROR')
  }, [kind])

  const reload = (label: string) => (
    <Button variant="tonal" onClick={() => window.location.reload()}>
      {label}
    </Button>
  )

  // 다른 빈·막힘 안내(EmptyState, 앱에서 열어 주세요 화면)와 같은 모양: 회색 아이콘 + 굵은 한 줄(+ 다시 시도 tonal).
  return (
    <Page className="justify-center px-gutter">
      {kind === 'notFound' && <EmptyState icon={magnifyingGlassIcon} title={t('error.notFound')} />}
      {kind === 'newVersion' && (
        <EmptyState
          icon={arrowSyncIcon}
          title={t('error.newVersion')}
          description={t('error.newVersionHint')}
          action={reload(t('error.newVersionAction'))}
        />
      )}
      {kind === 'unknown' && (
        <EmptyState icon={warningIcon} title={t('error.UNKNOWN')} action={reload(t('common.retry'))} />
      )}
    </Page>
  )
}
