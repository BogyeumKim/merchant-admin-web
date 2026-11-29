import { getLocale } from '@/shared/model/prefs-store'

import { BRIDGE_VERSION, type InboundMessage, type OutboundMessage } from './messages'
import type { Transport } from './bridge'

/**
 * 개발 브라우저 전용 가짜 앱. `import.meta.env.DEV`일 때만 동적 import된다.
 * 실제 앱과 같은 문자열 경로(`receive`)로 응답해 검증 로직도 함께 거친다.
 * locale은 지금 prefs 값(URL 쿼리 `lang` 초기값 포함)을 그대로 보낸다: 실제 앱도 쿼리와 같은 값을 보내므로
 * 브라우저에서 `?lang=en`으로 영어 화면을 확인할 수 있다.
 */
const devTokenMessage = (): InboundMessage => ({
  type: 'auth.token',
  version: BRIDGE_VERSION,
  payload: {
    token: 'dev-token',
    gen: 1,
    reason: 'initial',
    locale: getLocale(),
    appVersion: '1.0.0',
    appPlatform: 'IOS',
  },
})

export function createDevMockTransport(receive: (raw: string) => void): Transport {
  const reply = (message: InboundMessage) => setTimeout(() => receive(JSON.stringify(message)), 0)

  return {
    post: (raw) => {
      const message = JSON.parse(raw) as OutboundMessage
      console.debug('[bridge:dev-mock] web → app', message.type, message.payload)

      switch (message.type) {
        case 'auth.request':
          reply(devTokenMessage())
          break
        case 'auth.signOutRequest':
          // 실제 앱은 확인 대화상자 뒤 로그아웃하고 `auth.cleared`를 보낸다.
          if (window.confirm('[dev-mock] 로그아웃할까요?')) {
            reply({ type: 'auth.cleared', version: BRIDGE_VERSION, payload: {} })
          }
          break
        case 'nav.state':
          // 앱은 canGoBack=false 응답을 받으면 네이티브 뒤로가기를 한다. 브라우저에서는 할 일이 없다.
          break
        case 'nav.openNative':
          // 실제 앱은 해당 네이티브 화면을 연다(settings → router.push('/settings')). 브라우저에서는 기록만 남긴다.
          console.debug('[bridge:dev-mock] 네이티브 화면 열기', message.payload)
          break
        default:
          break
      }
    },
  }
}
