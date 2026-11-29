import { DEV_SCENARIO_USER_TYPE, getDevScenario } from '@/shared/config/dev-scenario'
import { getLocale } from '@/shared/model/prefs-store'

import { BRIDGE_VERSION, type InboundMessage, type OutboundMessage } from './messages'
import type { Transport } from './bridge'

/**
 * 개발 브라우저 전용 가짜 앱. `import.meta.env.DEV`일 때만 동적 import된다.
 * 실제 앱과 같은 문자열 경로(`receive`)로 응답해 검증 로직도 함께 거친다.
 * locale은 지금 prefs 값(URL 쿼리 `lang` 초기값 포함)을 그대로 보낸다: 실제 앱도 쿼리와 같은 값을 보내므로
 * 브라우저에서 `?lang=en`으로 영어 화면을 확인할 수 있다.
 * 토큰은 서명 없는 가짜 JWT다(`devToken`): 실제 앱처럼 userType 클레임으로 기능 상태 API 분기를 거치게 한다.
 */
const base64Url = (value: object) =>
  btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/**
 * 개발 시나리오(`?devScenario=`)에 맞는 userType 클레임만 든 **서명 없는** 가짜 JWT. 더미 값만 넣는다(sub 등 식별자 없음).
 * 서버에 보내면 401이다: dev-mock에서는 가맹점 API가 더미로 답한다(`entities/merchant/api/transport.ts`).
 */
const devToken = () =>
  `${base64Url({ alg: 'none', typ: 'JWT' })}.${base64Url({ userType: DEV_SCENARIO_USER_TYPE[getDevScenario()] })}.dev-mock-unsigned`

const devTokenMessage = (): InboundMessage => ({
  type: 'auth.token',
  version: BRIDGE_VERSION,
  payload: {
    token: devToken(),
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
      // 종류만 남긴다: payload에는 경로(nav.state)·범위(scope.select)가 실린다(경로·범위 로그 금지).
      console.debug('[bridge:dev-mock] web → app', message.type)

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
        case 'scope.select':
          // 실제 앱은 메모리에 두고 열린 모든 탭(보낸 탭 포함)에 scope로 보낸다. 탭이 하나뿐이라 그대로 되돌려 준다.
          reply({
            type: 'scope',
            version: BRIDGE_VERSION,
            payload: { path: (message as OutboundMessage<'scope.select'>).payload.path },
          })
          break
        default:
          break
      }
    },
  }
}
