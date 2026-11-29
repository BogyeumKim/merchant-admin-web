import { Smartphone } from 'lucide-react'

import { useT } from '@/shared/i18n'

/** 운영 빌드를 앱 밖(일반 브라우저)에서 열었을 때. 토큰을 받을 방법이 없으므로 아무 데이터도 부르지 않는다. */
export function OpenInAppScreen() {
  const t = useT()
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 px-gutter text-center">
      <Smartphone className="size-10 text-muted-foreground" aria-hidden />
      <h1 className="text-xl font-bold">{t('openInApp.title')}</h1>
      <p className="text-muted-foreground">{t('openInApp.body')}</p>
    </main>
  )
}
