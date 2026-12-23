import { Phone24Regular } from '@fluentui/react-icons/headless/svg/phone'

import { useT } from '@/shared/i18n'

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './empty'

/**
 * 운영 빌드를 앱 밖(일반 브라우저)에서 열었을 때. 토큰을 받을 방법이 없으므로 아무 데이터도 부르지 않는다.
 * 안쪽은 shadcn `Empty`다. 화면 전체 제목이라 제목 글자는 `h1`로 둔다(`EmptyTitle`은 div).
 */
export function OpenInAppScreen() {
  const t = useT()
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-gutter">
      <Empty className="gap-3 p-0">
        <EmptyHeader className="max-w-none gap-3">
          <EmptyMedia className="mb-0">
            <Phone24Regular className="size-10 text-muted-foreground" aria-hidden />
          </EmptyMedia>
          <EmptyTitle>
            <h1 className="text-2xl font-bold tracking-normal">{t('openInApp.title')}</h1>
          </EmptyTitle>
          <EmptyDescription className="text-base">{t('openInApp.body')}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </main>
  )
}
