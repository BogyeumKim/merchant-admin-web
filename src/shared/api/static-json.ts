import { type z } from 'zod'

import { anySignal } from './any-signal'
import { ApiError } from './errors'

const TIMEOUT_MS = 10_000

/**
 * 웹과 함께 배포된 같은 출처 정적 JSON(예: 빌드가 만든 `open-source-licenses.json`)을 받는다.
 * 서버 API가 아니므로 토큰을 싣지 않는다(`apiJson`과 달리 인증 헤더 없음). 웹과 같이 `/web/`(`BASE_URL`) 아래에서 받는다.
 * 배포마다 내용이 바뀌는데 파일 이름에 해시가 없어 매번 재검증한다(`no-cache`). 본문은 `schema`로 검증한다.
 */
export async function staticJson<T>(fileName: string, schema: z.ZodType<T>, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  let response: Response
  try {
    response = await fetch(`${import.meta.env.BASE_URL}${fileName}`, {
      signal: signal ? anySignal([signal, timeout]) : timeout,
      credentials: 'omit',
      cache: 'no-cache',
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError({ status: 0, code: timeout.aborted ? 'TIMEOUT' : 'NETWORK_ERROR' })
  }
  if (!response.ok) throw new ApiError({ status: response.status, code: 'UNKNOWN' })
  const parsed = schema.safeParse(await response.json().catch(() => null))
  if (!parsed.success) throw new ApiError({ status: response.status, code: 'INVALID_RESPONSE' })
  return parsed.data
}
