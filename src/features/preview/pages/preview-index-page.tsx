import { Link } from 'react-router'

import { Card } from '@/shared/ui/card'
import { PageContent, PageHeader } from '@/shared/ui/page'

import { PREVIEW_SCREENS, SCENARIOS, SCREEN_LABELS, previewPath } from '../scenarios'

const STATUS_SHORT = { available: '사용', unavailable: '미사용', suspended: '정지', notApplicable: '불가' } as const

/** `/preview` 시안 목록: 시나리오(행) × 화면(링크) 표. 개발 서버에서만 열린다. */
export function PreviewIndexPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col">
      <PageHeader title="디자인 시안" />
      <PageContent>
        <p className="px-1 text-sm text-muted-foreground">
          결정 전 확인용 시안이에요. 실제 화면·데이터와 연결되지 않고, 운영 빌드에는 들어가지 않아요.
        </p>
        <ul className="flex flex-col gap-3">
          {SCENARIOS.map((scenario) => (
            <li key={scenario.id}>
              <Card className="gap-3">
                <div className="flex flex-col gap-0.5">
                  <h2 className="text-lg font-semibold">{scenario.label}</h2>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {scenario.id} · {scenario.merchantCount}곳 · 문자{' '}
                    {STATUS_SHORT[scenario.features.smsRequest.status]}
                    {' · '}카카오 {STATUS_SHORT[scenario.features.kakaoRequest.status]}
                    {' · '}카드번호 {STATUS_SHORT[scenario.features.keyinRequest.status]}
                    {' · '}현금영수증 {STATUS_SHORT[scenario.features.cashReceipt.status]}
                    {' · '}취소 요청 {STATUS_SHORT[scenario.features.cancelRequest.status]}
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-4">
                  {PREVIEW_SCREENS.map((screen) => (
                    <Link
                      key={screen}
                      to={previewPath(screen, scenario.id)}
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-action-text underline-offset-4 hover:underline"
                    >
                      {SCREEN_LABELS[screen]}
                    </Link>
                  ))}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </PageContent>
    </main>
  )
}
