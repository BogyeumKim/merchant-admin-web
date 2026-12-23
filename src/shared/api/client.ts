import { z } from 'zod'

import { getAppVersionHeaders, getGeneration, getToken, reportUnauthorized } from '@/shared/auth'
import { postToApp, type BlockingCode } from '@/shared/bridge'
import { reportApiError } from '@/shared/lib/report-error'
import { getLocale } from '@/shared/model/prefs-store'

import { markSessionActivity } from './activity'
import { anySignal } from './any-signal'
import { ApiError, toErrorCode } from './errors'

/** 서버 응답이 10초를 넘으면 `TIMEOUT`(본문 읽기 포함). 토큰 대기 시간은 포함하지 않는다. */
const TIMEOUT_MS = 10_000

type RequestOptions = {
  /** 서버는 GET·POST·DELETE만 허용한다(그 밖은 405). 다른 메서드를 더하지 않는다. */
  method?: 'GET' | 'POST' | 'DELETE'
  body?: unknown
  /** TanStack Query의 `signal`을 넘기면 화면을 떠날 때 요청이 취소된다. */
  signal?: AbortSignal
}

/**
 * 실패(4xx/5xx)만 RFC 9457 ProblemDetail(`application/problem+json`) 본문이다:
 * `{ type, title, status, detail, code, data? }`. 성공(200)은 envelope 없이 DTO가 곧 본문이다.
 * 웹이 읽는 것은 `code`(문구는 이 값으로 번역)·`data`·`detail`(로그용, 화면에 쓰지 않음)뿐이다. `type`·`title`·`status`는
 * HTTP 상태와 같은 정보라 읽지 않는다(상태는 `response.status`).
 */
const errorEnvelopeSchema = z.looseObject({
  code: z.string().optional(),
  detail: z.string().optional(),
  data: z.record(z.string(), z.unknown()).nullish(),
})

function toApiError(response: Response, json: unknown): ApiError {
  // 프록시·WAF가 HTML로 응답할 수 있다: envelope가 아니면 503만 점검으로 보고 나머지(403 포함)는 알 수 없는 오류다.
  const parsed = errorEnvelopeSchema.safeParse(json)
  if (!parsed.success) {
    return new ApiError({ status: response.status, code: response.status === 503 ? 'MAINTENANCE' : 'UNKNOWN' })
  }
  const { code, detail, data } = parsed.data
  return new ApiError({ status: response.status, code: toErrorCode(code), message: detail, extras: data ?? {} })
}

async function readJson(response: Response, timeout: AbortSignal, signal?: AbortSignal): Promise<unknown> {
  try {
    return await response.json()
  } catch (error) {
    // 본문을 받는 중에 화면이 요청을 취소한 것은 서버 잘못이 아니다(계약 위반·점검으로 알리지 않는다).
    if (signal?.aborted) throw error
    if (timeout.aborted) throw new ApiError({ status: 0, code: 'TIMEOUT' })
    return null
  }
}

const pickString = (value: unknown) => (typeof value === 'string' ? value : undefined)

/** 서버 쪽 잘못(5xx, 점검 제외)과 응답 계약 위반만 앱 Sentry로 보낸다. 4xx·네트워크·타임아웃은 사용자 쪽 상황이라 보내지 않는다. */
function reportServerFault(error: ApiError): void {
  if (error.code === 'INVALID_RESPONSE' || (error.status >= 500 && error.code !== 'MAINTENANCE')) {
    reportApiError(error.status, error.code)
  }
}

/** 점검·필수 업데이트는 웹이 그리지 않고 앱의 차단 화면 흐름으로 넘긴다. 필요한 표시 값만 골라 보낸다. */
function forwardBlocking(error: ApiError): void {
  const isBlocking =
    (error.status === 503 && error.code === 'MAINTENANCE') || (error.status === 403 && error.code === 'UPDATE_REQUIRED')
  if (!isBlocking) return
  const code: BlockingCode = error.code === 'MAINTENANCE' ? 'MAINTENANCE' : 'UPDATE_REQUIRED'
  postToApp('api.blocking', {
    code,
    data: {
      startedAt: pickString(error.extras.startedAt),
      endsAt: pickString(error.extras.endsAt),
      minAppVersion: pickString(error.extras.minAppVersion),
    },
  })
}

type Sent = { response: Response; timeout: AbortSignal }

async function send(path: string, options: RequestOptions): Promise<Sent> {
  // 토큰이 올 때까지 기다린다(앱이 `auth.token`을 보내기 전 요청, 토큰 교체 중 요청).
  const token = await getToken(options.signal)
  const generation = getGeneration()

  const headers = new Headers({
    Accept: 'application/json, application/problem+json',
    'Accept-Language': getLocale(),
    Authorization: `Bearer ${token}`,
    ...getAppVersionHeaders(),
  })
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')

  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  const signal = options.signal ? anySignal([options.signal, timeout]) : timeout

  let response: Response
  try {
    // API는 같은 출처 루트의 `/api/**`다(웹의 `/web/` 접두 밖이라 BASE_URL을 붙이지 않는다). 다른 출처로 보내지 않는다.
    response = await fetch(path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal,
      // 쿠키를 쓰지 않는다: 인증은 Bearer 헤더뿐이다.
      credentials: 'omit',
      cache: 'no-store',
    })
  } catch (error) {
    if (options.signal?.aborted) throw error
    throw new ApiError({ status: 0, code: timeout.aborted ? 'TIMEOUT' : 'NETWORK_ERROR' })
  }

  if (!response.ok) {
    const error = toApiError(response, await readJson(response, timeout, options.signal))
    // 401만 세션을 끝낸다(재시도 없음). 403 FORBIDDEN, 503 SESSION_STORE_UNAVAILABLE은 토큰을 유지한다.
    if (response.status === 401) reportUnauthorized(error.code, generation)
    forwardBlocking(error)
    reportServerFault(error)
    throw error
  }

  markSessionActivity()
  return { response, timeout }
}

/** `path`는 같은 출처 루트 기준 `/api/...` 형태. 200 본문을 `schema`로 검증해 돌려준다(200 외 2xx·스키마 불일치는 `INVALID_RESPONSE`). */
export async function apiJson<T>(path: string, schema: z.ZodType<T>, options: RequestOptions = {}): Promise<T> {
  const { response, timeout } = await send(path, options)
  const parsed = response.status === 200 ? schema.safeParse(await readJson(response, timeout, options.signal)) : null
  if (!parsed?.success) {
    const error = new ApiError({ status: response.status, code: 'INVALID_RESPONSE' })
    reportServerFault(error)
    throw error
  }
  return parsed.data
}
