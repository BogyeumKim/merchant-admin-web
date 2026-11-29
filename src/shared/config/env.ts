import { z } from 'zod'

/** 카카오톡 채널 주소는 이 접두로 시작해야 한다(끝의 `/`까지 맞춰 호스트가 정확히 pf.kakao.com인 것만 통과). */
const KAKAO_CHANNEL_PREFIX = 'https://pf.kakao.com/'

/**
 * 환경 변수는 여기서 한 번만 검증한다. 비밀 값은 넣지 않는다(`VITE_*`는 번들에 그대로 들어간다).
 * `import.meta.env.VITE_X`처럼 정적으로 참조해야 빌드 때 치환된다.
 */
const envSchema = z.object({
  // 빈 값 = 같은 출처. 끝의 `/`는 경로와 합칠 때 겹치지 않도록 지운다.
  // 결제 요청(문자·카카오톡)도 이 서버의 `/api`를 거친다(서버가 결제 서버를 서버 간 호출). 웹은 결제 서버를 직접 부르지 않는다.
  apiBaseUrl: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).transform((value) => value.replace(/\/+$/, '')),
  // 카카오톡 상담 채널 주소. 카카오 채널(`https://pf.kakao.com/`)만 받는다: 다른 주소가 들어와도 앱 밖 임의 사이트로
  // 보내지 않게 `null`로 낮춘다(설정 실수로 화면 전체가 멈추지 않도록 parse 오류 대신 메뉴 행만 비활성 안내).
  kakaoChannelUrl: z
    .string()
    .transform((value) => value.trim())
    .transform((value) => (value.startsWith(KAKAO_CHANNEL_PREFIX) ? value : null)),
})

export const env = envSchema.parse({
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  kakaoChannelUrl: import.meta.env.VITE_KAKAO_CHANNEL_URL ?? '',
})
