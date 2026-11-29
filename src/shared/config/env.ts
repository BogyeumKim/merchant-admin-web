import { z } from 'zod'

/**
 * 환경 변수는 여기서 한 번만 검증한다. 비밀 값은 넣지 않는다(`VITE_*`는 번들에 그대로 들어간다).
 * `import.meta.env.VITE_X`처럼 정적으로 참조해야 빌드 때 치환된다.
 */
const envSchema = z.object({
  // 빈 값 = 같은 출처. 끝의 `/`는 경로와 합칠 때 겹치지 않도록 지운다.
  apiBaseUrl: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).transform((value) => value.replace(/\/+$/, '')),
})

export const env = envSchema.parse({
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
})
