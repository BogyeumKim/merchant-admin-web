import { z } from 'zod'

/**
 * 환경 변수는 여기서 한 번만 검증한다. 비밀 값은 넣지 않는다(`VITE_*`는 번들에 그대로 들어간다).
 * `import.meta.env.VITE_X`처럼 정적으로 참조해야 빌드 때 치환된다.
 */
const envSchema = z.object({
  // 빈 값 = 같은 출처. 끝의 `/`는 경로와 합칠 때 겹치지 않도록 지운다.
  apiBaseUrl: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).transform((value) => value.replace(/\/+$/, '')),
  // 결제 요청(문자·카카오톡)을 받는 별도 결제 서버 주소. 빈 값 = 아직 없음(더미 응답).
  // 다른 출처이므로 실제 호출 전에 CSP connect-src(vite.config.ts cspPlugin)와 서버 CORS를 함께 맞춘다.
  paymentApiBaseUrl: z
    .union([z.literal(''), z.url({ protocol: /^https?$/ })])
    .transform((value) => value.replace(/\/+$/, '')),
})

export const env = envSchema.parse({
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  paymentApiBaseUrl: import.meta.env.VITE_PAYMENT_API_BASE_URL ?? '',
})
