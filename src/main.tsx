import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from '@/app/app'
import { bootstrap } from '@/app/bootstrap'
import { getRouter } from '@/app/router'
import { adoptDevScenarioFromUrl } from '@/shared/config/dev-scenario'
import { adoptInitialPrefsFromUrl } from '@/shared/model/initial-prefs'

import './index.css'

// 1) 앱이 URL에 붙인 초기 테마·언어(`?theme=dark&lang=en`)를 가장 먼저 prefs에 넣고 주소에서 지운다.
//    라우터는 만들 때 주소를 읽으므로 반드시 이 뒤에 만든다(쿼리가 라우터 상태에 남지 않게).
adoptInitialPrefsFromUrl()
//    개발 서버에서만: 계정 시나리오(`?devScenario=terminal`)를 읽고 지운다. 운영 빌드에서는 아무것도 하지 않는다.
adoptDevScenarioFromUrl()
// 2) 라우터를 만들어 현재 탭 chunk를 토큰 대기와 병렬로 받기 시작한다.
getRouter()

const container = document.getElementById('root')
if (!container) throw new Error('#root not found')

// 3) 브리지 구독을 React보다 먼저 건다(첫 auth.token을 놓치지 않게). <html>의 lang·data-theme도 여기서 동기로 맞춘다.
void bootstrap().then((mode) => {
  createRoot(container).render(
    <StrictMode>
      <App bridgeAvailable={mode !== 'none'} />
    </StrictMode>,
  )
})
